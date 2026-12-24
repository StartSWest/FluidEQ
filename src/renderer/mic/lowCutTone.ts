/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoiceSettings } from '../../common/dsp/voiceStage';
import { responseOf } from './lowCutResponse';

/**
 * What the Mic's Low cut's page says of its curve to a theme's device, and the
 * points it says it at: evenly along a logarithm from 20 Hz to 4 kHz, which
 * is a voice's foot and body, and where a cut can stand is half of it.
 */

export const LOW_CUT_STEPS = 240;
export const LOW_CUT_TOP_HZ = 4000;
const LOW_HZ = 20;

const hzAt = (point: number): number =>
  LOW_HZ * (LOW_CUT_TOP_HZ / LOW_HZ) ** (point / LOW_CUT_STEPS);

/** The point nearest a frequency. */
export const lowCutPoint = (hz: number): number =>
  Math.round(
    (Math.log(hz / LOW_HZ) / Math.log(LOW_CUT_TOP_HZ / LOW_HZ)) * LOW_CUT_STEPS,
  );

interface ILowCutTone {
  /** Where the cut stands, in Hz; 0 while there is none. */
  corner: number;
  /** What the cut and "Close to the mic" do, in dB, at each point. */
  curve: readonly number[];
}

/** A thousandth of a decibel is a hundredth of a pixel, and a third of the text. */
const rounded = (db: number): number => Math.round(db * 1000) / 1000;

/** The page's curve as its dials stand: switched off, it is the same, at rest. */
export const lowCutTone = (
  shown: Pick<IVoiceSettings, 'lowCutHz' | 'proximityDb'>,
  rate: number,
): ILowCutTone => {
  const response = responseOf(shown, true, rate);
  return {
    corner: shown.lowCutHz,
    curve: Array.from({ length: LOW_CUT_STEPS + 1 }, (_, point) =>
      rounded(response(hzAt(point))),
    ),
  };
};
