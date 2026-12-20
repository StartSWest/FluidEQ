/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type IDspSettings } from '../dsp/chain';
import { DE_ESSER_PRESET_BY_ID } from '../dsp/deEsserPresets';
import type { ISoundFigures } from '../soundChat/soundChat';
import { SOUND_FILTERS, type TSoundFilter } from '../soundChat/soundDraft';
import { smartDeviation, type ISmartBalance } from './smartBalance';

/**
 * The rack of a Smart EQ preset: the genre's own, with each filter judged
 * against what was measured of this record.
 *
 * Every rule here takes something away from a finished record or leaves it
 * alone, with one exception (the De-esser), because that is what FluidEQ's
 * own research on playing masters back says (`genreRack.ts`): no exciter on
 * a top that is already bright, no widening of what the mix placed, no
 * invented sub under a bass that has one. A filter the genre keeps off is
 * never switched on: a style's own records are better without it, whatever
 * one record measures.
 */

/** Why a row of the card is as it is: a code and the figure behind it. */
export type TSmartWhy =
  | { code: 'excess' | 'lack'; db: number }
  | { code: 'retouch'; which: TSmartRetouchWord }
  | { code: 'style'; halved: boolean }
  | { code: 'wide' | 'bright' | 'deep' | 'sibilant'; db: number }
  | { code: 'level'; lu: number }
  | { code: 'peak'; dbtp: number };

export type TSmartRetouchWord =
  'warmer' | 'brighter' | 'moreBass' | 'lessBass' | 'gentler' | 'stronger';

/** The side this little under the mid is a wide record already. */
export const SMART_WIDE_SIDE_DB = -8;
/** A top this far over the balance needs no harmonics added. */
export const SMART_BRIGHT_TOP_DB = 1;
/** A bottom this far over the balance needs no bass generated under it. */
export const SMART_DEEP_BOTTOM_DB = 1.5;
/** 5 to 8 kHz this far over 2 to 3 kHz is an S that cuts. */
export const SMART_SIBILANT_DB = 4;

export interface ISmartRackAsk {
  /** The rack as it plays: what is the listener's own is kept from it. */
  current: IDspSettings;
  /** The rack to start from: the genre's, or an empty one with a ceiling. */
  start: IDspSettings;
  figures: ISoundFigures;
  balance: ISmartBalance | undefined;
}

/**
 * The start's filters on the listener's rack. Only the filters a draft may
 * change come from the start; the Master, the Normalizer, the Room, Game
 * mode, Crossfade and the surround switch stay as they play.
 */
export const smartStartRack = (
  current: IDspSettings,
  start: IDspSettings,
): IDspSettings => {
  let settings: IDspSettings = { ...current, enabled: true };
  SOUND_FILTERS.forEach((filter) => {
    if (filter !== 'master') {
      settings = { ...settings, [filter]: start[filter] };
    }
  });
  return settings;
};

export const smartRack = ({
  current,
  start,
  figures,
  balance,
}: ISmartRackAsk): {
  settings: IDspSettings;
  whys: Partial<Record<TSoundFilter, TSmartWhy>>;
} => {
  let settings = smartStartRack(current, start);
  const whys: Partial<Record<TSoundFilter, TSmartWhy>> = {};

  // Already wide: Dimension keeps what it narrows (the bass) and widens
  // nothing more of a mix that is wide as it came.
  const { dimension } = settings;
  const widens =
    dimension.midWidth > 1 ||
    dimension.highWidth > 1 ||
    dimension.decorrelation > 0;
  if (
    dimension.enabled &&
    widens &&
    figures.sideDb !== undefined &&
    figures.sideDb > SMART_WIDE_SIDE_DB
  ) {
    const narrowed = {
      ...dimension,
      presetId: '',
      midWidth: Math.min(1, dimension.midWidth),
      highWidth: Math.min(1, dimension.highWidth),
      decorrelation: 0,
    };
    const does =
      narrowed.lowWidth !== 1 ||
      narrowed.midWidth !== 1 ||
      narrowed.highWidth !== 1;
    settings = { ...settings, dimension: { ...narrowed, enabled: does } };
    whys.dimension = { code: 'wide', db: -figures.sideDb };
  }

  // Already bright: no harmonics on top of a top that has them.
  const top = smartDeviation(balance, 6_300, 12_500);
  if (settings.exciter.enabled && top > SMART_BRIGHT_TOP_DB) {
    settings = {
      ...settings,
      exciter: { ...settings.exciter, enabled: false },
    };
    whys.exciter = { code: 'bright', db: top };
  }

  // Already deep: Bass Forge generates what this record already carries.
  const bottom = smartDeviation(balance, 50, 80);
  if (settings.bassForge.enabled && bottom > SMART_DEEP_BOTTOM_DB) {
    settings = {
      ...settings,
      bassForge: { ...settings.bassForge, enabled: false },
    };
    whys.bassForge = { code: 'deep', db: bottom };
  }

  // The one filter switched on by a measurement: an S region standing well
  // over the presence under it, taken down by the gentlest profile there is.
  const sibilance =
    smartDeviation(balance, 5_000, 8_000) -
    smartDeviation(balance, 2_000, 3_150);
  if (!settings.deEsser.enabled && sibilance > SMART_SIBILANT_DB) {
    settings = {
      ...settings,
      deEsser: {
        ...settings.deEsser,
        ...DE_ESSER_PRESET_BY_ID.gentle.settings,
        presetId: DE_ESSER_PRESET_BY_ID.gentle.id,
        enabled: true,
      },
    };
    whys.deEsser = { code: 'sibilant', db: sibilance };
  }

  return { settings, whys };
};
