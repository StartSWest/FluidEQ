/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  clampFrequency,
  clampGain,
  clampQuality,
  FilterTypeEnum,
  type IEqCuts,
  type IFiltersMap,
  type IGraphicEqPoint,
} from '../constants';
import { clampCorrectionGain } from '../correctionRange';
import {
  clampDspSettings,
  DSP_DEFAULTS,
  type IDspSettings,
} from '../dsp/chain';
import { portableDspChainSettings } from '../dsp/dspChainPresetFile';
import { GAME_OWN_CURVE_ID, isGameCurveVoicing } from '../dsp/gameCurves';
import { hasEqCut, toEqCuts } from '../eqCuts';
import { gamingProfileName } from '../gaming';
import {
  diffFromBase,
  fromBase64Url,
  mergeOntoBase,
  through,
  toBase64Url,
  withSharedProfileNames,
} from '../presetShare/presetShareCode';
import { withoutInvisible } from '../userPresetsFile';
import GAMING_BASE_V1 from './gamingShareBase1.json';

/**
 * A whole Gaming profile as one line of text, the way a preset travels as
 * `FQP1.` (Ivan, 2026-12-03: "approved, build the gaming sharing"): `FQG1.`
 * and the profile, compressed.
 *
 * It carries what the Gaming Lab tunes: the rack whole — the Game filter,
 * the Room and Game mode among it — and the curve the profile plays on its
 * Preset layer, as it is heard (its strength baked into its gains, so the
 * code never depends on a curve library the other machine may not have).
 * What the rack holds that is the listener's own stays home, as a shared
 * preset leaves it: the Normalizer and the Master (`portableDspChainSettings`),
 * and the Room's head and bass management, which fit somebody's ears and
 * speakers and nothing about the game.
 *
 * The low and high cut travel too, as the two slopes the Tone tab's dials
 * set: they are part of how the profile sounds and fit nobody's ears or
 * speakers in particular. Bands and Tone added to a game from the EQ page
 * are in the curve by the time a code is made (`gamingShareSound.ts`).
 *
 * Two things travel only when asked. The Room, which a poster may keep to
 * themselves, and the headphone correction, which is left out by default
 * (Ivan accepted the call on 2026-12-03): it fits the poster's headphones
 * and the person taking the profile has their own.
 *
 * The rack is stored as its difference from a base FROZEN on 2026-12-03
 * (`gamingShareBase1.json`), for the reason the preset code gives: diffed
 * against whatever the defaults are on the day it is read, a code made today
 * would change its sound the first time a default moved. A field added later
 * is absent from that base and comes back at its default through the rack's
 * clamp.
 *
 * Reading is as strict as a pasted preset's: a code past `GAMING_CODE_MAX`
 * characters is refused before it is unpacked, unpacking stops at
 * `GAMING_JSON_MAX` bytes, no key named `__proto__` is ever assigned, every
 * name loses its invisible characters, every number is clamped where it
 * plays, a filter type the EQ does not know drops its band, and a stage's
 * profile id survives only as a factory name.
 */

export const GAMING_CODE_VERSION = 1;
export const GAMING_CODE_PREFIX = 'FQG';
/**
 * Longest payload read, in characters. The largest profile the encoder can
 * write — every limit below at its most, a 1024-point curve and correction,
 * 64 bands, eight long game names — measured 8,075 (2026-12-03); an
 * ordinary one with a 127-point AutoEQ curve and correction, 984.
 */
export const GAMING_CODE_MAX = 12000;
/** Unpacking stops here: that largest profile unpacked to 30,027 bytes. */
export const GAMING_JSON_MAX = 64 * 1024;
/** The games a profile says it was made for. */
export const MADE_FOR_MAX = 8;
/** A game's name, cut where a list can still show it whole. */
const GAME_NAME_MAX = 80;
/** Bands kept of a curve or a correction: more than any EQ here plays. */
const BANDS_MAX = 64;
/** Points kept of a sampled curve: AutoEQ's finest publishes 127. */
const POINTS_MAX = 1024;

const CODE_PATTERN = /FQG(\d{1,3})\.([A-Za-z0-9_-]+)/;

/** What the Lab plays as a profile's curve, as it is heard. */
export interface ISharedGamingCurve {
  /** The Preset layer's id: a game curve's, or the game's own curve. */
  voicingId: string;
  /** Its bands as heard, keyed by their place. */
  filters: IFiltersMap;
  /** Its points, for a curve that plays as a sampled line. */
  graphicEq?: IGraphicEqPoint[];
}

/** A headphone correction as it is heard, at full strength. */
export interface ISharedHeadphone {
  filters: IFiltersMap;
  graphicEq?: IGraphicEqPoint[];
}

export interface ISharedGamingProfile {
  name: string;
  dsp: IDspSettings;
  curve?: ISharedGamingCurve;
  headphone?: ISharedHeadphone;
  /** The low and high cut, while either is on. */
  cuts?: IEqCuts;
  /** The games it was tuned on, as the poster's Gaming Lab named them. */
  madeFor: string[];
}

/** What goes into a code: the profile's sound, and what to leave out. */
export interface IGamingShareInput {
  name: string;
  dsp: IDspSettings;
  /** The curve's bands as heard, or its points. */
  curve?: {
    voicingId: string;
    bands?: IShareBand[];
    points?: IGraphicEqPoint[];
  };
  headphone?: { bands: IShareBand[]; points?: IGraphicEqPoint[] };
  /** The low and high cut as they are heard. */
  cuts?: IEqCuts;
  madeFor: readonly string[];
  /** The Room travels; off, the profile arrives with the Room off. */
  includeRoom: boolean;
  /** The headphone correction travels: off unless the poster asks. */
  includeHeadphone: boolean;
}

/** One band as it plays: what a code carries of a filter. */
export interface IShareBand {
  type: FilterTypeEnum;
  frequency: number;
  gain: number;
  quality: number;
}

export type TGamingCodeProblem = 'missing' | 'newer' | 'damaged';

export type TGamingCodeRead =
  | { ok: true; profile: ISharedGamingProfile }
  | { ok: false; problem: TGamingCodeProblem };

type TRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is TRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const FILTER_TYPES = new Set<string>(Object.values(FilterTypeEnum));

/** Rounded where the ear stops telling them apart, so codes stay short. */
const round = (value: number, places: number): number => {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
};

/**
 * The Room as a shared profile carries it: its shape, never the head or the
 * bass management, which belong to the listener (`roomPresets.ts`, "Like
 * the head it is the listener's").
 */
const roomWithoutListener = (
  room: IDspSettings['room'],
): IDspSettings['room'] => ({
  ...room,
  head: DSP_DEFAULTS.room.head,
  bassManagement: DSP_DEFAULTS.room.bassManagement,
  crossoverHz: DSP_DEFAULTS.room.crossoverHz,
});

/** The rack a code carries: portable, the Room shaped or left at home. */
export const sharedGamingRack = (
  dsp: IDspSettings,
  includeRoom: boolean,
): IDspSettings => {
  const portable = portableDspChainSettings(dsp);
  return {
    ...portable,
    room: includeRoom
      ? roomWithoutListener(portable.room)
      : { ...DSP_DEFAULTS.room },
  };
};

const packBands = (bands: readonly IShareBand[]): unknown[] =>
  bands
    .slice(0, BANDS_MAX)
    .map((band) => [
      band.type,
      round(band.frequency, 1),
      round(band.gain, 2),
      round(band.quality, 3),
    ]);

const packPoints = (points: readonly IGraphicEqPoint[]): unknown[] =>
  points
    .slice(0, POINTS_MAX)
    .map((point) => [round(point.frequency, 1), round(point.gain, 2)]);

/** Each name once, on one line, cut to a length a list can show. */
export const cleanMadeFor = (names: readonly unknown[]): string[] => {
  const kept: string[] = [];
  names.forEach((name) => {
    if (typeof name !== 'string' || kept.length >= MADE_FOR_MAX) {
      return;
    }
    const clean = Array.from(withoutInvisible(name))
      .slice(0, GAME_NAME_MAX)
      .join('')
      .trim();
    if (
      clean !== '' &&
      !kept.some((one) => one.toLowerCase() === clean.toLowerCase())
    ) {
      kept.push(clean);
    }
  });
  return kept;
};

/** The profile as a share code, `FQG1.` and its payload. */
export const encodeGamingShareCode = async (
  input: IGamingShareInput,
): Promise<string> => {
  const name = gamingProfileName(withoutInvisible(input.name));
  if (!name) {
    throw new Error('A shared Gaming profile needs a name.');
  }
  const rack = sharedGamingRack(input.dsp, input.includeRoom);
  const { curve } = input;
  const headphone = input.includeHeadphone ? input.headphone : undefined;
  const madeFor = cleanMadeFor(input.madeFor);
  const payload = JSON.stringify({
    n: name,
    d: diffFromBase(rack, GAMING_BASE_V1) ?? {},
    ...(curve && (curve.bands?.length || curve.points?.length)
      ? {
          c: {
            v: curve.voicingId,
            ...(curve.points?.length
              ? { p: packPoints(curve.points) }
              : { b: packBands(curve.bands ?? []) }),
          },
        }
      : {}),
    ...(headphone && (headphone.bands.length || headphone.points?.length)
      ? {
          h: {
            b: packBands(headphone.bands),
            ...(headphone.points?.length
              ? { p: packPoints(headphone.points) }
              : {}),
          },
        }
      : {}),
    // Slopes, low then high. A FluidEQ from before the cuts travelled reads
    // the rest and passes over this key.
    ...(hasEqCut(input.cuts) && input.cuts
      ? { x: [input.cuts.low, input.cuts.high] }
      : {}),
    ...(madeFor.length > 0 ? { g: madeFor } : {}),
  });
  const packed = await through(
    new TextEncoder().encode(payload),
    new CompressionStream('deflate-raw'),
    GAMING_JSON_MAX * 4,
  );
  if (!packed) {
    throw new Error('The Gaming profile could not be compressed');
  }
  return `${GAMING_CODE_PREFIX}${GAMING_CODE_VERSION}.${toBase64Url(packed)}`;
};

/** The first Gaming profile code anywhere in `text`. */
export const findGamingShareCode = (
  text: string,
): { version: number; payload: string } | undefined => {
  const match = CODE_PATTERN.exec(text);
  return match ? { version: Number(match[1]), payload: match[2] } : undefined;
};

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Bands as packed, each checked; one that is not a band is left out. */
const readBands = (
  value: unknown,
  gainOf: (gain: number) => number,
): IShareBand[] =>
  (Array.isArray(value) ? value.slice(0, BANDS_MAX) : []).flatMap((band) => {
    if (!Array.isArray(band) || band.length !== 4) {
      return [];
    }
    const [type, frequency, gain, quality] = band as unknown[];
    if (
      typeof type !== 'string' ||
      !FILTER_TYPES.has(type) ||
      !finite(frequency) ||
      !finite(gain) ||
      !finite(quality)
    ) {
      return [];
    }
    return [
      {
        type: type as FilterTypeEnum,
        frequency: clampFrequency(frequency),
        gain: gainOf(gain),
        quality: clampQuality(quality),
      },
    ];
  });

/** Bands as the EQ keeps them, keyed by their place. */
const filtersOf = (bands: readonly IShareBand[]): IFiltersMap => {
  const filters: IFiltersMap = {};
  bands.forEach((band, index) => {
    const id = String(index);
    filters[id] = { id, ...band };
  });
  return filters;
};

const readPoints = (
  value: unknown,
  gainOf: (gain: number) => number,
): IGraphicEqPoint[] =>
  (Array.isArray(value) ? value.slice(0, POINTS_MAX) : []).flatMap((point) => {
    if (!Array.isArray(point) || point.length !== 2) {
      return [];
    }
    const [frequency, gain] = point as unknown[];
    return finite(frequency) && finite(gain)
      ? [{ frequency: clampFrequency(frequency), gain: gainOf(gain) }]
      : [];
  });

/**
 * The curve: a game curve's id, or the game's own; never a name a stranger
 * chose, which the rest of the app would look up as one of its own layers.
 */
const readCurve = (value: unknown): ISharedGamingCurve | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const voicingId =
    typeof value.v === 'string' && isGameCurveVoicing(value.v)
      ? value.v
      : GAME_OWN_CURVE_ID;
  const points = readPoints(value.p, clampGain);
  if (points.length > 0) {
    return { voicingId, filters: {}, graphicEq: points };
  }
  const filters = filtersOf(readBands(value.b, clampGain));
  return Object.keys(filters).length > 0 ? { voicingId, filters } : undefined;
};

/** A correction at a correction's reach, never a slider's (`correctionRange`). */
const readHeadphone = (value: unknown): ISharedHeadphone | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const filters = filtersOf(readBands(value.b, clampCorrectionGain));
  const points = readPoints(value.p, clampCorrectionGain);
  if (Object.keys(filters).length === 0 && points.length === 0) {
    return undefined;
  }
  return { filters, ...(points.length > 0 ? { graphicEq: points } : {}) };
};

/** The cuts as the dials can set them (`toEqCuts`), or none. */
const readCuts = (value: unknown): IEqCuts | undefined =>
  Array.isArray(value) && value.length === 2
    ? toEqCuts({ low: value[0], high: value[1] })
    : undefined;

/** The profile inside `text`, checked and clamped, or why there is none. */
export const readGamingShareCode = async (
  text: string,
): Promise<TGamingCodeRead> => {
  const found = findGamingShareCode(text);
  if (!found) {
    return { ok: false, problem: 'missing' };
  }
  if (found.version !== GAMING_CODE_VERSION) {
    return {
      ok: false,
      problem: found.version > GAMING_CODE_VERSION ? 'newer' : 'damaged',
    };
  }
  const damaged: TGamingCodeRead = { ok: false, problem: 'damaged' };
  if (found.payload.length > GAMING_CODE_MAX) {
    return damaged;
  }
  const packed = fromBase64Url(found.payload);
  if (!packed) {
    return damaged;
  }
  const bytes = await through(
    packed,
    new DecompressionStream('deflate-raw'),
    GAMING_JSON_MAX,
  );
  if (!bytes) {
    return damaged;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes),
    );
  } catch {
    return damaged;
  }
  if (
    !isRecord(parsed) ||
    typeof parsed.n !== 'string' ||
    (parsed.d !== undefined && !isRecord(parsed.d)) ||
    (parsed.g !== undefined && !Array.isArray(parsed.g))
  ) {
    return damaged;
  }
  const name = gamingProfileName(withoutInvisible(parsed.n));
  if (!name) {
    return damaged;
  }
  const rack = withSharedProfileNames(
    portableDspChainSettings(
      clampDspSettings(mergeOntoBase(parsed.d ?? {}, GAMING_BASE_V1)),
    ),
  );
  const curve = readCurve(parsed.c);
  const headphone = readHeadphone(parsed.h);
  const cuts = readCuts(parsed.x);
  return {
    ok: true,
    profile: {
      name,
      dsp: { ...rack, room: roomWithoutListener(rack.room) },
      ...(curve ? { curve } : {}),
      ...(headphone ? { headphone } : {}),
      ...(cuts ? { cuts } : {}),
      madeFor: cleanMadeFor(Array.isArray(parsed.g) ? parsed.g : []),
    },
  };
};
