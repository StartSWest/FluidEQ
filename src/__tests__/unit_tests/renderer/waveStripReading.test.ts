/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What a strip hears (`waveStripReading.ts`; Ivan, 2026-12-22: "smooth ...
 * and useful, that marks real values"): each place at the level of its own
 * notes, the peak it has just been held over it, and all of it at rest in
 * silence.
 */

import type { IStripReading } from 'common/waveStrip';
import {
  advanceStrip,
  createStripState,
  curveAt,
  stripLevel,
} from 'renderer/waveStripReading';

const FRAME_MS = 1000 / 60;
const WIDTH = 400;
const spectrum: IStripReading = {
  from: 'spectrum',
  rise: 20,
  fall: 150,
  detail: 16,
  taper: 0,
  inset: 0,
  seconds: 6,
};
const bandsOf = (level: (place: number) => number) =>
  Array.from({ length: 64 }, (_, index) => level(index / 63));
const quiet = bandsOf(() => 0);

const play = (
  state: ReturnType<typeof createStripState>,
  reading: IStripReading,
  bands: readonly number[],
  seconds: number,
  wave: readonly number[] = [],
) => {
  let isMoving = false;
  for (let ms = 0; ms < seconds * 1000; ms += FRAME_MS) {
    isMoving = advanceStrip(state, reading, { bands, wave }, FRAME_MS);
  }
  return isMoving;
};

describe('what a strip hears', () => {
  it('reads each place at the level of its own notes, low at the left', () => {
    const state = createStripState();
    // One step per reading, so the loudest of each is the level itself.
    const steps = bandsOf((place) => Math.floor(Math.min(15, place * 16)) / 20);
    play(state, spectrum, steps, 1);
    const level = stripLevel(state, spectrum, WIDTH, 'now');
    [0, 5, 10, 15].forEach((index) => {
      expect(level(((index + 0.5) / 16) * WIDTH)).toBeCloseTo(index / 20, 2);
    });
  });

  it('holds a peak where the sound has been, then lets it down', () => {
    const state = createStripState();
    play(
      state,
      spectrum,
      bandsOf(() => 0.8),
      1,
    );
    play(state, spectrum, quiet, 0.5);
    const now = stripLevel(state, spectrum, WIDTH, 'now');
    const peak = stripLevel(state, spectrum, WIDTH, 'peak');
    expect(now(200)).toBeLessThan(0.15);
    expect(peak(200)).toBeCloseTo(0.8, 2);
    play(state, spectrum, quiet, 1);
    expect(peak(200)).toBeLessThan(0.6);
    expect(peak(200)).toBeGreaterThan(0.1);
  });

  it('comes to rest in silence, and moves again with sound', () => {
    const state = createStripState();
    expect(
      play(
        state,
        spectrum,
        bandsOf(() => 0.8),
        0.1,
      ),
    ).toBe(true);
    expect(play(state, spectrum, quiet, 6)).toBe(false);
    const { run } = state;
    play(state, spectrum, quiet, 1);
    expect(state.run).toBe(run);
    expect(
      play(
        state,
        spectrum,
        bandsOf(() => 0.8),
        0.1,
      ),
    ).toBe(true);
  });

  it('comes down the same at any frame rate', () => {
    const fallen = (frameMs: number) => {
      const state = createStripState();
      play(
        state,
        spectrum,
        bandsOf(() => 0.8),
        1,
      );
      for (let ms = 0; ms < 150; ms += frameMs) {
        advanceStrip(state, spectrum, { bands: quiet, wave: [] }, frameMs);
      }
      return state.levels[8];
    };
    expect(fallen(10)).toBeCloseTo(0.4, 1);
    expect(fallen(50)).toBeCloseTo(fallen(10), 3);
  });

  it('draws the trace by how loud the music is, whatever it was scaled to', () => {
    const reading: IStripReading = { ...spectrum, from: 'wave' };
    const trace = new Array<number>(256).fill(1);
    const heightAt = (loudness: number) => {
      const state = createStripState();
      play(
        state,
        reading,
        bandsOf(() => loudness),
        1,
        trace,
      );
      return stripLevel(state, reading, WIDTH, 'now')(200);
    };
    expect(heightAt(0.8)).toBeCloseTo(0.8, 2);
    expect(heightAt(0.2)).toBeCloseTo(0.2, 2);
  });

  it('runs the song left: the newest at the right, gone once it has passed', () => {
    const reading: IStripReading = { ...spectrum, from: 'song', seconds: 4 };
    const state = createStripState();
    play(
      state,
      reading,
      bandsOf(() => 0.9),
      1,
    );
    const level = stripLevel(state, reading, WIDTH, 'now');
    expect(level(WIDTH - 10)).toBeGreaterThan(0.5);
    expect(level(WIDTH * 0.5)).toBe(0);
    play(state, reading, quiet, 2);
    const later = stripLevel(state, reading, WIDTH, 'now');
    expect(later(WIDTH - 10)).toBeLessThan(0.05);
    expect(later(WIDTH * 0.4)).toBeGreaterThan(0.5);
    expect(play(state, reading, quiet, 6)).toBe(false);
  });

  it('swings a line either side of its rest by that place’s level', () => {
    const state = createStripState();
    play(
      state,
      spectrum,
      bandsOf((place) => (place < 0.5 ? 0.8 : 0)),
      1,
    );
    const line = curveAt(
      {
        form: 'swing',
        y: 14,
        reach: 10,
        length: 20,
        sag: 0,
        drift: 0,
        start: 0,
      },
      stripLevel(state, spectrum, WIDTH, 'now'),
      state,
      WIDTH,
    );
    expect(line(105)).toBeCloseTo(14 - 8, 1);
    expect(line(115)).toBeCloseTo(14 + 8, 1);
    expect(line(305)).toBeCloseTo(14, 1);
  });
});
