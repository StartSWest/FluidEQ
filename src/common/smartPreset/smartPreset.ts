/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { FilterTypeEnum } from '../constants';
import {
  clampDspSettings,
  type IDspSettings,
  type IEqSettings,
} from '../dsp/chain';
import { portableDspCurve } from '../dsp/dspChainPresetFile';
import {
  SOUND_BAND_HZ,
  SOUND_DRAFT_ID,
  type ISoundFigures,
  type ISoundProfile,
} from '../soundChat/soundChat';
import type { TSoundFilter } from '../soundChat/soundDraft';
import {
  SMART_FROM_HZ,
  SMART_TO_HZ,
  smartAgreement,
  smartBalance,
  smartDeviation,
  type ISmartBalance,
} from './smartBalance';
import { fitSmartCurve, type TCurveGain } from './smartCurve';
import { smartTexture } from './smartTexture';
import {
  smartRack,
  smartStartRack,
  type TSmartRetouchWord,
  type TSmartWhy,
} from './smartRack';

/**
 * Smart EQ makes a whole preset (Ivan, 2026-12-10: "instead of only tuning a
 * curve to actually create the full DSP preset ... so user can either use
 * claude or any external AI or use FluidEQ own smart EQ feature"): what Tune
 * with AI's assistant does with a reference, done by rule, for a member with
 * no AI at all.
 *
 * The assistant's brief (`soundBrief.ts`) is the specification, and each of
 * its judgements is a number here:
 * - "The measurement says what this record is; the style says what it is
 *   meant to be": the genre's own preset is the start, and its curve is
 *   moved by where this record stands against the balance Smart correction
 *   holds every record to (`smartBalance.ts`).
 * - "A good profile rarely needs more than 4": a band is cut 4 dB at most
 *   and lifted 3 ("prefer cuts to boosts"), and a record is taken six tenths
 *   of the way, never all of it: the smallest change that moves it.
 * - "Where a genre's notes say a filter stays off, keep it off"
 *   (`smartRack.ts`).
 * - The check and its limits are the assistant's own (`smartTrimAfter`).
 *
 * Pure: the measurement comes in as figures and the preset goes out as
 * settings. What a curve's bands do is asked of the caller (`gainAt`).
 * Kept out of `common/dsp`, whose every file is in the DSP receipts'
 * fingerprint.
 */

/** How much of the way to the balance a record is taken. */
export const SMART_STRENGTH = 0.6;
const STRENGTH_OF = { gentler: 0.5, stronger: 1.4 } as const;
/** The most a correction asks of any third octave: down, and up. */
export const SMART_MOST_CUT_DB = 4;
export const SMART_MOST_LIFT_DB = 3;
/** Where the genre's curve leans one way, a correction the other way is halved. */
export const SMART_LEAN_KEEPS = 0.5;
const LEAN_FROM_DB = 0.5;
/** Past this much between an album's songs, one preset is a compromise. */
export const SMART_COMPROMISE_DB = 8;

/** What a member asks of a preset already made, with one press each. */
export interface ISmartRetouch {
  tone?: 'warmer' | 'brighter';
  bass?: 'moreBass' | 'lessBass';
  strength?: 'gentler' | 'stronger';
}

/** What the check asked back of the Maximizer, on top of the genre's own. */
export interface ISmartTrim {
  driveDb: number;
  ceilingDb: number;
  /** The loudness that was taken back, as it was measured, LU. */
  wasLu?: number;
  /** The true peak that was taken back, as it was measured. */
  wasDbtp?: number;
}

export interface ISmartPresetAsk {
  /** The reference: one song's figures, or an album's as one sound. */
  figures: ISoundFigures;
  /** An album's measured songs, each on its own; none for one song. */
  songs?: readonly ISoundFigures[];
  /** The rack as it plays now. */
  current: IDspSettings;
  /** The genre's preset, or an empty rack with a ceiling and no curve. */
  start: { settings: IDspSettings; curve?: IEqSettings | undefined };
  retouch?: ISmartRetouch;
  trim?: ISmartTrim;
  gainAt: TCurveGain;
  /** The genre preset `start` is, by its id; none for an empty start. */
  genre?: string | undefined;
}

export interface ISmartPreset {
  settings: IDspSettings;
  curve: IEqSettings | undefined;
  /** The start as it would play untouched: what the card's rows are against. */
  from: { settings: IDspSettings; curve: IEqSettings | undefined };
  /** Why each band of the curve is as it is, by its place among the bands. */
  bandWhys: (TSmartWhy | undefined)[];
  filterWhys: Partial<Record<TSoundFilter, TSmartWhy>>;
  /** Too little was heard to judge the tone: the curve is the start's own. */
  unjudged: boolean;
  /** An album whose songs are this far apart, where one preset is a compromise. */
  compromiseDb?: number;
}

/** 0 at `fromHz`, 1 at `toHz`, straight between on a log axis; either way round. */
const ramp = (hz: number, fromHz: number, toHz: number): number =>
  Math.max(0, Math.min(1, Math.log(hz / fromHz) / Math.log(toHz / fromHz)));

/** What each retouch asks of a frequency, dB. */
const RETOUCH_DB: Record<
  Exclude<TSmartRetouchWord, 'gentler' | 'stronger'>,
  (hz: number) => number
> = {
  warmer: (hz) => 1.5 * ramp(hz, 800, 200) - 1.5 * ramp(hz, 1_500, 5_000),
  brighter: (hz) => 2 * ramp(hz, 2_000, 6_300),
  moreBass: (hz) => 2.5 * ramp(hz, 300, 100),
  lessBass: (hz) => -2.5 * ramp(hz, 300, 100),
};
/** How much further a band may move for a retouch than for a correction. */
const RETOUCH_REACH_DB = 2.5;

const tenth = (value: number): number => Math.round(value * 10) / 10;

const nearestBand = (hz: number): number =>
  SOUND_BAND_HZ.reduce(
    (best, one, band) =>
      Math.abs(Math.log(one / hz)) <
      Math.abs(Math.log(SOUND_BAND_HZ[best] / hz))
        ? band
        : best,
    0,
  );

/** How far the record stands from the balance where a band of the curve acts. */
const deviationAt = (
  balance: ISmartBalance | undefined,
  type: string,
  hz: number,
): number => {
  if (type === FilterTypeEnum.LSC) {
    return smartDeviation(balance, 50, Math.max(63, hz));
  }
  if (type === FilterTypeEnum.HSC) {
    return smartDeviation(balance, Math.min(8_000, hz), 12_500);
  }
  return balance?.deviationDb[nearestBand(hz)] ?? 0;
};

const widestSpread = (songs: readonly ISoundFigures[]): number => {
  const shapes = songs.map((song) => {
    const level =
      song.spectrumDb.reduce((sum, value) => sum + value, 0) /
      song.spectrumDb.length;
    return song.spectrumDb.map((value) => value - level);
  });
  return Math.max(
    0,
    ...SOUND_BAND_HZ.map((_, band) => {
      const values = shapes.map((shape) => shape[band] ?? 0);
      return Math.max(...values) - Math.min(...values);
    }),
  );
};

/** An empty rack as a start: switched on, with a ceiling and nothing else. */
export const smartNeutralStart = (none: IDspSettings): IDspSettings => ({
  ...none,
  enabled: true,
  maximizer: {
    ...none.maximizer,
    enabled: true,
    presetId: '',
    driveDb: 0,
    ceilingDb: -1,
  },
});

export const buildSmartPreset = ({
  figures,
  songs,
  current,
  start,
  retouch = {},
  trim,
  gainAt,
  genre,
}: ISmartPresetAsk): ISmartPreset => {
  const balance = smartBalance(figures.spectrumDb);
  const agreement = smartAgreement(songs);
  const strength =
    SMART_STRENGTH * (retouch.strength ? STRENGTH_OF[retouch.strength] : 1);
  const startCurve = start.curve;
  const leans = SOUND_BAND_HZ.map((hz) =>
    startCurve ? gainAt(startCurve, hz) : 0,
  );

  // What the measurement asks of each third octave.
  const correction = SOUND_BAND_HZ.map((_, band) => {
    if (!balance?.judged[band]) {
      return 0;
    }
    const asked = -balance.deviationDb[band] * strength * agreement[band];
    const against =
      Math.abs(leans[band]) >= LEAN_FROM_DB &&
      Math.sign(asked) !== Math.sign(leans[band]);
    return Math.max(
      -SMART_MOST_CUT_DB,
      Math.min(SMART_MOST_LIFT_DB, against ? asked * SMART_LEAN_KEEPS : asked),
    );
  });
  // What the member asked on top, in words of one press.
  const words = [retouch.tone, retouch.bass].filter(
    (word) => word !== undefined,
  );
  const asked = SOUND_BAND_HZ.map((hz) =>
    words.reduce((sum, word) => sum + RETOUCH_DB[word](hz), 0),
  );
  const extra = words.length > 0 ? RETOUCH_REACH_DB : 0;

  const { curve, moves } = fitSmartCurve({
    start: startCurve,
    targetDb: correction.map((value, band) => value + asked[band]),
    // The judged stretch alone: a shelf held to no change at 16 kHz cannot
    // also take 4 dB off at 12.5, and the fit gave up most of the cut.
    counted: SOUND_BAND_HZ.map(
      (hz) => hz >= SMART_FROM_HZ * 0.99 && hz <= SMART_TO_HZ * 1.01,
    ),
    reach: {
      upDb: SMART_MOST_LIFT_DB + extra,
      downDb: SMART_MOST_CUT_DB + extra,
    },
    gainAt,
  });

  // Each moved band's reason, by its place among the bands that play.
  const bandWhys: (TSmartWhy | undefined)[] = [];
  let place = 0;
  (curve?.bands ?? []).forEach((band, index) => {
    if (!band.enabled) {
      return;
    }
    const move = moves.find((one) => one.index === index);
    if (move) {
      const at = nearestBand(band.frequency);
      const byWord = words
        .map((word) => ({ word, db: RETOUCH_DB[word](band.frequency) }))
        .sort((a, b) => Math.abs(b.db) - Math.abs(a.db))[0];
      const stands = deviationAt(balance, band.type, band.frequency);
      bandWhys[place] =
        byWord && Math.abs(byWord.db) > Math.abs(correction[at])
          ? { code: 'retouch', which: byWord.word }
          : {
              code: move.byDb < 0 ? 'excess' : 'lack',
              db: tenth(Math.abs(stands)),
            };
    }
    place += 1;
  });

  const rack = smartRack({
    current,
    start: start.settings,
    figures,
    balance,
  });
  let { settings } = rack;
  const filterWhys = { ...rack.whys };
  // A retouch's character or the style's own, on the knob EQ's Texture
  // (`smartTexture.ts`).
  const textured = smartTexture({
    settings,
    tone: retouch.tone,
    bass: retouch.bass,
    balance,
    genre,
    crestDb: figures.crestDb,
  });
  settings = textured.settings;
  if (textured.why) {
    filterWhys.knobEq = textured.why;
  }
  const from = smartStartRack(current, start.settings);

  if (trim && (trim.driveDb !== 0 || trim.ceilingDb !== 0)) {
    settings = {
      ...settings,
      maximizer: {
        ...settings.maximizer,
        enabled: true,
        presetId: '',
        driveDb: settings.maximizer.driveDb + trim.driveDb,
        ceilingDb: settings.maximizer.ceilingDb + trim.ceilingDb,
      },
    };
    if (trim.wasLu !== undefined && trim.driveDb !== 0) {
      filterWhys.maximizer = { code: 'level', lu: trim.wasLu };
    } else if (trim.wasDbtp !== undefined) {
      filterWhys.maximizer = { code: 'peak', dbtp: trim.wasDbtp };
    }
  }

  const spread = songs && songs.length > 1 ? widestSpread(songs) : 0;
  return {
    settings,
    curve,
    from: { settings: from, curve: startCurve },
    bandWhys,
    filterWhys,
    unjudged: balance === undefined,
    ...(spread > SMART_COMPROMISE_DB ? { compromiseDb: tenth(spread) } : {}),
  };
};

/** One song's check of a preset: the figures a draft's card shows. */
export interface ISmartChecked {
  truePeakDbtp: number;
  againstBeforeLu: number;
}

/** The assistant's own limits (`soundTools.ts`, `tryDraft`). */
export const SMART_PEAK_MOST_DBTP = -0.95;
export const SMART_LEVEL_MOST_LU = 1;
/** How many times a preset is made again for its check before it is told as it is. */
export const SMART_CHECK_ROUNDS = 4;

/**
 * What a check asks of the next try, or nothing when the preset is inside
 * both limits on every song it was checked on - or cannot be brought inside
 * them by level, when one song is over and another as far under.
 *
 * Loudness is taken back at the Maximizer's Drive, where it is one decibel
 * for one LU on anything not yet at the ceiling, and a peak over the limit
 * by lowering the ceiling under it.
 */
export const smartTrimAfter = (
  trim: ISmartTrim | undefined,
  checks: readonly ISmartChecked[],
): ISmartTrim | undefined => {
  if (checks.length === 0) {
    return undefined;
  }
  const had = trim ?? { driveDb: 0, ceilingDb: 0 };
  const level =
    checks.reduce((sum, check) => sum + check.againstBeforeLu, 0) /
    checks.length;
  const outside = checks.some(
    (check) => Math.abs(check.againstBeforeLu) > SMART_LEVEL_MOST_LU,
  );
  const peak = Math.max(...checks.map((check) => check.truePeakDbtp));
  const byLevel = outside && Math.abs(level) >= 0.2 ? tenth(level) : 0;
  const byPeak = peak > SMART_PEAK_MOST_DBTP ? tenth(peak + 1 + 0.1) : 0;
  if (byLevel === 0 && byPeak === 0) {
    return undefined;
  }
  return {
    driveDb: tenth(had.driveDb - byLevel),
    ceilingDb: tenth(had.ceilingDb - byPeak),
    ...(byLevel !== 0
      ? { wasLu: had.wasLu ?? tenth(level) }
      : { ...(had.wasLu !== undefined ? { wasLu: had.wasLu } : {}) }),
    ...(byPeak !== 0
      ? { wasDbtp: had.wasDbtp ?? tenth(peak) }
      : { ...(had.wasDbtp !== undefined ? { wasDbtp: had.wasDbtp } : {}) }),
  };
};

/** A Smart EQ preset as the draft that plays: through the rack's own clamp. */
export const smartProfile = (
  preset: Pick<ISmartPreset, 'settings' | 'curve'>,
  name: string,
): ISoundProfile => {
  const { modifiedFrom: _from, ...rest } = preset.settings;
  const curve = preset.curve ? portableDspCurve(preset.curve) : undefined;
  return {
    name: name.trim().slice(0, 40),
    settings: clampDspSettings({ ...rest, presetId: SOUND_DRAFT_ID }),
    ...(curve ? { curve } : {}),
  };
};
