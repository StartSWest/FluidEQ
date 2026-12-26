/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IScenePack } from 'common/scenePacks';
import { RUN_COAST_S } from 'common/spectrumEnergy';
import type { ISceneFrame } from './sceneGl';

/**
 * A drawing that stands still in silence, and is not drawn while it does.
 *
 * A scene at rest is drawn thirty times a second (`sceneRest.ts`), because
 * most of them drift with no music. One that reads no clock has nothing to
 * drift by: handed the same frame twice it makes the same picture twice, and
 * FluidEQ is to open on such a graph, in a window left open all day. It is
 * left on the screen instead, where its place says so (`standsInSilence`).
 *
 * Judged on what the scene is handed and not on what is thought to change it,
 * so a slider moved, the window's Brightness, a resize or the first sound
 * draws again on its own frame, whoever moved it.
 */

/** What a drawing moves by with nothing played and nothing changed. */
const CLOCKS = /\b(uTime|uTap)\b/;

/** Asked on every resting frame, of a source that can be 256 KB. */
const answered = new WeakMap<IScenePack, boolean>();

/** Whether the scene's picture depends on nothing but what it is handed. */
export const readsNoClock = (pack: IScenePack): boolean => {
  const known = answered.get(pack);
  if (known !== undefined) {
    return known;
  }
  // A world's nodes move by clocks of their own.
  const answer = pack.world === undefined && !CLOCKS.test(pack.source);
  answered.set(pack, answer);
  return answer;
};

/** Never handed to a scene, or only as a clock it does not read. */
const TIMES: ReadonlySet<string> = new Set([
  'timeSeconds',
  'musicSeconds',
  'deltaMs',
  'playing',
  // Its age, which grows for as long as nobody taps.
  'tap',
]);

/** Under half a step of an eight-bit colour, whatever the number scales. */
const SAME_WITHIN = 0.0005;

/**
 * Turns a second under which the music's wheel has nowhere left to go: what
 * it has still to coast is its speed by `RUN_COAST_S`. Left standing sooner,
 * the picture was drawn again for two seconds each time the wheel had crept
 * on by as much as can be told.
 */
const WHEEL_STILL = SAME_WITHIN / RUN_COAST_S;

/**
 * Frames alike before the picture is left: two seconds of a resting scene's
 * thirty. The worker eases some of what it is handed on its own (the spectrum
 * that lingers), and the picture arrives after the frame does.
 */
export const STANDS_AFTER_FRAMES = 60;

type TReadings = Uint8Array | Float32Array;

const isReadings = (value: unknown): value is TReadings =>
  value instanceof Uint8Array || value instanceof Float32Array;

const isSame = (a: unknown, b: unknown): boolean => {
  if (Object.is(a, b)) {
    return true;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) < SAME_WITHIN;
  }
  if (isReadings(a) && isReadings(b)) {
    return (
      a.length === b.length &&
      a.every((value, at) => Math.abs(value - b[at]) < SAME_WITHIN)
    );
  }
  if (
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    a === null ||
    b === null
  ) {
    return false;
  }
  const mine = Object.entries(a);
  const theirs = b as Record<string, unknown>;
  return (
    mine.length === Object.keys(b).length &&
    mine.every(([key, value]) => key in b && isSame(value, theirs[key]))
  );
};

/** The runner fills the same arrays again for every frame. */
const copyOf = (value: unknown): unknown => {
  if (isReadings(value)) {
    return value.slice();
  }
  return typeof value === 'object' && value !== null
    ? Object.fromEntries(
        Object.entries(value).map(([key, part]) => [key, copyOf(part)]),
      )
    : value;
};

const handed = (frame: ISceneFrame): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(frame).filter(([name]) => !TIMES.has(name)),
  );

/**
 * `drawn` to draw the frame; `stopped` for the first that need not be, when
 * the worker is told to stop as well; `standing` for the rest.
 */
export type TSceneStand = 'drawn' | 'stopped' | 'standing';

export interface ISceneStandWatch {
  /** One frame of a scene at rest, and how it is drawn: its size and program. */
  frame(frame: ISceneFrame, drawnAs: string): TSceneStand;
  /** The next frame is drawn, whatever it is. */
  reset(): void;
}

export const createStandWatch = (): ISceneStandWatch => {
  let held: unknown;
  let heldAs = '';
  let alike = 0;
  return {
    frame: (frame, drawnAs) => {
      const next = handed(frame);
      if (
        !held ||
        heldAs !== drawnAs ||
        frame.musicRun[1] > WHEEL_STILL ||
        !isSame(held, next)
      ) {
        held = copyOf(next);
        heldAs = drawnAs;
        alike = 0;
        return 'drawn';
      }
      alike += 1;
      if (alike < STANDS_AFTER_FRAMES) {
        return 'drawn';
      }
      return alike === STANDS_AFTER_FRAMES ? 'stopped' : 'standing';
    },
    reset: () => {
      held = undefined;
      alike = 0;
    },
  };
};
