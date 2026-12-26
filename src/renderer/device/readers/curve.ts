/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../../common/smoothing';
import { CURVE_TONE_STEPS } from '../../dsp/curveTone';
import {
  createEqSpectrum,
  EQ_SPECTRUM_LONGEST_STEP_MS,
  followSpectrum,
  powerOf,
  type IEqSpectrumReading,
} from '../../dsp/dspEqSpectrum';
import type { ISpectrumTap } from '../../dsp/HeardSpectrum';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Curve's one reading for a device: the sound as it is heard, at the
 * points the curve itself is told by. The curve is no reading: it is what the
 * page says (`DspCurveDevice.tsx`).
 *
 * It rises and falls here, by the EQ graph's own measure and by the clock.
 * That graph eases the rack's taps alone; the window's capture comes with
 * nothing but its analyser's averaging, which is counted in reads and not in
 * time, and at 240 frames a second a device's bars shook (Ivan, 2026-12-23:
 * "needs to be smooth no super fast").
 */

const MIN_HZ = 20;
const MAX_HZ = 20_000;
/** Under everything a device draws. */
const SILENT_DB = -96;
/**
 * How fast the picture is let down once the sound stops, as a half-life in
 * decibels: the board goes on drawing for 0.7 s then, and ten of these fit.
 */
const LET_DOWN_MS = 70;

/** Where one point's stretch ends and the next one's begins. */
const STRETCH_ENDS = Array.from(
  { length: CURVE_TONE_STEPS + 1 },
  (_, point) =>
    MIN_HZ * (MAX_HZ / MIN_HZ) ** ((point + 0.5) / CURVE_TONE_STEPS),
);

const atPoints = (
  { axis, levels }: IEqSpectrumReading,
  out: Float64Array,
): void => {
  let slice = 0;
  let before = SILENT_DB;
  STRETCH_ENDS.forEach((end, point) => {
    // The loudest of the slices it stands for: three to a point, and a lone
    // note must not fall between two. Where it has none, the one before it.
    let loudest = slice < axis.length && axis[slice] < end ? SILENT_DB : before;
    while (slice < axis.length && axis[slice] < end) {
      loudest = Math.max(loudest, levels[slice]);
      slice += 1;
    }
    out[point] = loudest;
    before = loudest;
  });
};

const startCurveReader = (
  tap: () => ISpectrumTap | undefined,
): TDeviceReader => {
  const spectrum = createEqSpectrum();
  const levels = new Float64Array(STRETCH_ENDS.length).fill(SILENT_DB);
  const target = new Float64Array(STRETCH_ENDS.length);
  const held = new Float64Array(STRETCH_ENDS.length);
  let before = Number.NEGATIVE_INFINITY;
  return (now, isPlaying) => {
    const heard = isPlaying ? tap() : undefined;
    const elapsed = now - before;
    before = now;
    if (heard) {
      atPoints(spectrum.read(heard.analyser, heard.sampleRate), levels);
      powerOf(levels, target);
      followSpectrum(held, target, elapsed, levels);
    } else {
      const share = getEaseFactor(
        Math.min(elapsed, EQ_SPECTRUM_LONGEST_STEP_MS),
        LET_DOWN_MS,
      );
      levels.forEach((db, point) => {
        levels[point] = db + (SILENT_DB - db) * share;
      });
      powerOf(levels, held);
    }
    levels.forEach((db, point) => {
      levels[point] = Math.max(SILENT_DB, db);
    });
    // A copy: it crosses to a worker, which must not take the levels with it.
    return { spectrum: Float32Array.from(levels) };
  };
};

export default startCurveReader;
