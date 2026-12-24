/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { easeNeedle, needleSharesOf } from '../../dsp/knobEqNeedle';
import type { IOutputLevel } from '../../graph/outputLevel';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Knob EQ's readings for a device: where its two needles stand, 0 at
 * rest and 1 at the top of the scale, following the output's level by the
 * weight they have on FluidEQ's own page (`DspKnobEqNeedles.tsx`).
 */
const startKnobEqReader = (
  levels: () => readonly IOutputLevel[],
): TDeviceReader => {
  let shown: [left: number, right: number] = [0, 0];
  let before: number | undefined;
  return (now, isPlaying) => {
    if (!isPlaying) {
      // At rest at once: in silence no later frame may come to let them fall.
      shown = [0, 0];
      before = undefined;
      return { vuL: 0, vuR: 0 };
    }
    const elapsed = now - (before ?? now);
    before = now;
    const [left, right] = needleSharesOf(levels());
    shown = [
      easeNeedle(shown[0], left, elapsed),
      easeNeedle(shown[1], right, elapsed),
    ];
    return { vuL: shown[0], vuR: shown[1] };
  };
};

export default startKnobEqReader;
