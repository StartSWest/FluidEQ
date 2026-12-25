/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { FilterTypeEnum } from '../../common/constants';
import {
  DSP_DEFAULTS,
  type IEqBandSettings,
  type IEqSettings,
} from '../../common/dsp/chain';
import modelledQuality from '../../common/dsp/eqModel';
import { cookbookRateOf } from '../graph/utils';
import type { IPlayedBand } from '../graph/widthGrips';
import { rackDesignRate } from './dspEqResponses';

/** The Width dial's own range. */
export const RACK_WIDEST = 0.1;
export const RACK_NARROWEST = 18;

export interface IRackBandWidth {
  /** What the EQ's character multiplies the band's Q by. */
  factor: number;
  /** The band at that Q, before the character holds it at its own ends. */
  played: IPlayedBand;
  /** And after, as its curve is drawn. */
  shown: IPlayedBand;
}

/**
 * How wide a band of the rack's Equaliser plays: at the Q its character makes
 * of the one it is set to, by the law it plays, and as its filter is built
 * (`dspEqResponses.ts`).
 */
export const rackBandWidth = (
  eq: IEqSettings,
  band: IEqBandSettings,
  sampleRate: number,
  matched: boolean,
): IRackBandWidth => {
  const { frequency, gainDb } = band;
  const type = band.type as FilterTypeEnum;
  const playedAt = (quality: number) =>
    modelledQuality({ type, gainDb, quality }, eq.model, eq.modelAmount);
  const factor = playedAt(1);
  const quality = band.quality * factor;
  const rate = cookbookRateOf(
    { type, quality },
    matched,
    rackDesignRate(eq, sampleRate),
  );
  return {
    factor,
    played: { frequency, quality, sampleRate: rate },
    shown: { frequency, quality: playedAt(band.quality), sampleRate: rate },
  };
};

/** The Q a band goes back to, as its Width dial does. */
export const rackHomeQuality = (
  index: number,
  { quality }: IEqBandSettings,
): number => DSP_DEFAULTS.eq.bands[index]?.quality ?? quality;
