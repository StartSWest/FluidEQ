/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../../common/smoothing';
import { easeBandLevel, getBandLevelExact } from '../../utils/bandLevel';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The EQ page's sliders for a device: the music at each band's frequency, 0
 * to 1, eased as the light inside today's sliders is (`BandLevels.tsx`). Not
 * in its twelve steps: those spare a restyle a frame, and a device is painted
 * whole anyway.
 */

/** What the page knows of the sound, and of its bands, at this moment. */
export interface IMainEqSound {
  /** The graph's slices, low to high; none in silence. */
  points: readonly { x: number; y: number }[];
  /** The bands' frequencies, in the order of the row. */
  frequencies: readonly number[];
}

/** After a pause the first frame eases from where the light was. */
const LONGEST_FRAME_MS = 200;

/**
 * Half the way down in this, once there is no sound: out within the moment a
 * device goes on being drawn after it (`DeviceBoard.tsx`, 700 ms), never in one
 * step.
 */
const SILENCE_FALL_MS = 100;

const startMainEqReader = (sound: () => IMainEqSound): TDeviceReader => {
  let shown = new Float32Array(0);
  let before: number | undefined;
  return (now) => {
    const { points, frequencies } = sound();
    const elapsed = Math.min(LONGEST_FRAME_MS, now - (before ?? now));
    before = now;
    if (shown.length !== frequencies.length) {
      shown = new Float32Array(frequencies.length);
    }
    frequencies.forEach((frequency, index) => {
      // No spectrum is silence, or no capture.
      shown[index] =
        points.length === 0
          ? shown[index] * (1 - getEaseFactor(elapsed, SILENCE_FALL_MS))
          : easeBandLevel(
              shown[index],
              getBandLevelExact(points, frequency),
              elapsed,
            );
    });
    // A copy: it crosses to a worker, which must not take the levels with it.
    return { levels: shown.slice() };
  };
};

export default startMainEqReader;
