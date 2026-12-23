/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IEqSettings } from '../../common/dsp/chain';
import { clampGain, NO_GAIN_FILTER_TYPES } from '../../common/constants';

const hasNoGain = (type: string): boolean =>
  (NO_GAIN_FILTER_TYPES as readonly string[]).includes(type);

/**
 * A curve as it is heard at a strength, for the picture of it.
 *
 * The Curve card's graph drew the curve as it was written while its Strength
 * changed what played: at 143 % a peak of +4.8 dB is heard as one of +6.9,
 * and nothing on the graph moved (Ivan, 2026-12-22). By the sound's own rule
 * (`getVoicingFilters`): the gains alone scale, to a hundredth of a decibel,
 * and a filter with no gain to scale stays as it is.
 */
export const curveAtStrength = (
  curve: IEqSettings,
  strength: number,
): IEqSettings =>
  strength === 1
    ? curve
    : {
        ...curve,
        bands: curve.bands.map((band) =>
          hasNoGain(band.type)
            ? band
            : {
                ...band,
                gainDb: clampGain(
                  Math.round(band.gainDb * strength * 100) / 100,
                ),
              },
        ),
      };

/**
 * The gain to write for a dot put down at `heardDb` on that picture, in the
 * dial's own steps. None at no strength: every dot is on the zero line then,
 * and where one is dropped says nothing of its gain.
 */
export const writtenGain = (
  heardDb: number,
  strength: number,
): number | undefined =>
  strength > 0 ? Math.round((heardDb / strength) * 10) / 10 : undefined;
