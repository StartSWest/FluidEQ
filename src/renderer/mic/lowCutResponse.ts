/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IVoiceSettings } from '../../common/dsp/voiceStage';
import { FilterTypeEnum } from '../../common/constants';
import { cookbookGain } from '../graph/utils';

/**
 * What the Mic's low cut does to a voice, for the page's picture and for a
 * theme's device: the same two fixed filters, and the same rumble reckoned.
 */

/** `FEQ_VOICE_PROXIMITY_HZ`: where "Close to the mic" shelves. */
const PROXIMITY_HZ = 180;
/** The rumble is reckoned up to twice the corner. */
const RUMBLE_SPAN = 2;

/** Up to twice the corner, or twice the shelf's when only it is on. */
export const rumbleTopOf = ({ lowCutHz }: Pick<IVoiceSettings, 'lowCutHz'>) =>
  RUMBLE_SPAN * (lowCutHz > 0 ? lowCutHz : PROXIMITY_HZ);

/** A third of an octave, and how far hum must stand over it to be named. */
export const THIRD = 2 ** (1 / 3);
export const HUM_LIFT_DB = 8;

/** The two fixed filters' response, dB, at a stream's rate. */
export const responseOf = (
  voice: Pick<IVoiceSettings, 'lowCutHz' | 'proximityDb'>,
  on: boolean,
  rate: number,
) => {
  if (!on) {
    return () => 0;
  }
  const cut =
    voice.lowCutHz > 0
      ? cookbookGain(
          {
            type: FilterTypeEnum.HPQ,
            frequency: Math.min(voice.lowCutHz, rate * 0.45),
            gain: 0,
            quality: Math.SQRT1_2,
          },
          rate,
        )
      : () => 0;
  const shelf =
    voice.proximityDb > 0
      ? cookbookGain(
          {
            type: FilterTypeEnum.LSC,
            frequency: PROXIMITY_HZ,
            gain: -voice.proximityDb,
            quality: Math.SQRT1_2,
          },
          rate,
        )
      : () => 0;
  return (hz: number) => cut(hz) + shelf(hz);
};
