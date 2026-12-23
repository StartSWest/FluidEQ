/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { CURVE_TONE_STEPS } from '../../dsp/curveTone';
import {
  createEqSpectrum,
  type IEqSpectrumReading,
} from '../../dsp/dspEqSpectrum';
import type { ISpectrumTap } from '../../dsp/HeardSpectrum';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Curve's one reading for a device: the sound as it is heard, with the
 * graph's own rise and fall, at the points the curve itself is told by. The
 * curve is no reading: it is what the page says (`DspCurveDevice.tsx`).
 */

const MIN_HZ = 20;
const MAX_HZ = 20_000;
/** Under everything a device draws. */
const SILENT_DB = -96;

/** Where one point's stretch ends and the next one's begins. */
const STRETCH_ENDS = Array.from(
  { length: CURVE_TONE_STEPS + 1 },
  (_, point) =>
    MIN_HZ * (MAX_HZ / MIN_HZ) ** ((point + 0.5) / CURVE_TONE_STEPS),
);

const atPoints = ({ axis, levels }: IEqSpectrumReading): Float32Array => {
  const out = new Float32Array(STRETCH_ENDS.length);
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
  return out;
};

const startCurveReader = (
  tap: () => ISpectrumTap | undefined,
): TDeviceReader => {
  const spectrum = createEqSpectrum();
  return (_now, isPlaying) => {
    const heard = isPlaying ? tap() : undefined;
    return {
      spectrum: heard
        ? atPoints(spectrum.read(heard.analyser, heard.sampleRate))
        : new Float32Array(STRETCH_ENDS.length).fill(SILENT_DB),
    };
  };
};

export default startCurveReader;
