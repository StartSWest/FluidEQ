/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * An object meter moves about its reading and never instead of it (Ivan,
 * 2026-12-22: a liquid "moves like liquid", "and at the same time useful,
 * that marks the real dB values"), and rests when the sound does.
 */

import type { IMeterColumn, IMeterObject } from 'common/meterObject';
import { pieceCount } from 'renderer/graph/meter/meterObjectBox';
import {
  surfaceAt,
  type IMeterLane,
} from 'renderer/graph/meter/meterObjectColumn';
import {
  MOST_BULGE,
  MOST_TILT,
  motionAtRest,
  moveObject,
  objectMoves,
} from 'renderer/graph/meter/meterObjectMotion';
import { labelsThatFit } from 'renderer/graph/meter/meterObjectPrint';

const TRAVEL = 350;
const PIECES = { safe: ['a'], hot: ['a'], over: ['a'] };
const INKS = { safe: '#ffffff', hot: '#ffffff', over: '#ffffff' };
const column = (extra: Partial<IMeterColumn> = {}): IMeterColumn => ({
  width: 24,
  height: 6,
  pitch: 6,
  pieces: PIECES,
  rise: 'cut',
  flow: [],
  ...extra,
});
// Only what the motion reads: how thick the liquid is, whether the head is loose.
const objectWith = (thick: number) =>
  ({
    column: column({
      liquid: { depth: 2.8, thick, surface: INKS, edge: '#ffffff' },
    }),
    head: { isLoose: true },
    motes: [],
  }) as unknown as IMeterObject;

/** Three hits a second and a half apart, then silence; `see` after each frame. */
const play = (
  object: IMeterObject,
  seconds: number,
  frameMs: number,
  see: (motion: ReturnType<typeof motionAtRest>, level: number) => void,
) => {
  const motion = motionAtRest();
  for (let now = 0; now <= seconds * 1000; now += frameMs) {
    const since = now % 500;
    const level = now < 1500 ? 0.4 + 0.5 * Math.exp(-since / 160) : 0;
    moveObject(motion, [level * TRAVEL, level * TRAVEL], now, object);
    see(motion, level);
  }
  return motion;
};

const laneOf = (
  object: IMeterObject,
  motion: ReturnType<typeof motionAtRest>,
  level: number,
) => ({ object, level, motion: motion.lanes[0] }) as unknown as IMeterLane;

describe("an object meter's motion", () => {
  it.each([16, 50, 200])(
    'keeps a liquid about its reading at %i ms a frame',
    (ms) => {
      const object = objectWith(0);
      let widest = 0;
      play(object, 1.5, ms, (motion, level) => {
        const heights = Array.from({ length: 201 }, (_, at) =>
          surfaceAt(laneOf(object, motion, level), at / 100 - 1),
        );
        const mean = heights.reduce((sum, y) => sum + y, 0) / heights.length;
        expect(Math.abs(mean)).toBeLessThan(0.4);
        widest = Math.max(widest, ...heights.map(Math.abs));
        expect(motion.lanes[0].level).toBe(level * TRAVEL);
      });
      expect(widest).toBeLessThan(MOST_TILT + MOST_BULGE + 1.5);
      // Control: it does move, or the rest would hold for a painted line.
      expect(widest).toBeGreaterThan(1);
    },
  );

  it('slops less the thicker it is', () => {
    const swing = (thick: number) => {
      let most = 0;
      play(objectWith(thick), 1.5, 16, (motion) => {
        most = Math.max(most, Math.abs(motion.lanes[0].tilt.at));
      });
      return most;
    };
    expect(swing(1)).toBeLessThan(swing(0) * 0.5);
  });

  it('is at rest soon after the sound, and lets the frames stop', () => {
    const object = objectWith(0);
    const playing = play(object, 1, 16, () => undefined);
    expect(objectMoves(playing)).toBe(true);
    expect(objectMoves(play(object, 6, 16, () => undefined))).toBe(false);
  });

  it('never throws a loose head under its column', () => {
    let highest = 0;
    play(objectWith(0), 3, 16, (motion) => {
      expect(motion.lanes[0].toss.at).toBeGreaterThanOrEqual(0);
      highest = Math.max(highest, motion.lanes[0].toss.at);
    });
    expect(highest).toBeGreaterThan(1);
  });
});

describe("an object meter's scale", () => {
  it('ends a piece exactly at -12 dB at every height', () => {
    [52, 98, 186, 353, 556].forEach((travel) => {
      const count = pieceCount(column({ pitch: 23.5 }), travel);
      expect((count * 48) % 60).toBe(0);
    });
  });

  it('keeps 0, -60 and -12 apart on a short window, and all on a tall one', () => {
    const labels = [0, -6, -12, -20, -30, -40, -60].map((db) => ({
      db,
      picture: 'figures',
      aspect: 1,
      from: 0,
      to: 1,
    }));
    const kept = labelsThatFit(labels, 10, 60).map(({ db }) => db);
    expect(kept).toEqual(expect.arrayContaining([0, -60, -12]));
    expect(kept).not.toContain(-6);
    expect(labelsThatFit(labels, 10, 350)).toHaveLength(7);
  });
});
