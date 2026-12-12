/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  DSP_DEFAULTS,
  clampDspSettings,
  type IDspSettings,
  type IEqSettings,
} from '../dsp/chain';
import { portableDspCurve } from '../dsp/dspChainPresetFile';
import { KNOB_EQ_VOICES } from '../dsp/knobEqStage';
import { FilterTypeEnum } from '../constants';
import {
  SOUND_BASES,
  SOUND_DRAFT_ID,
  type ISoundDraftRow,
  type ISoundProfile,
  type TSoundBasis,
} from './soundChat';

/**
 * A draft as the assistant asks for it, made into a profile that can play.
 *
 * The assistant never hands over a whole rack: it names the Curve's bands
 * and, filter by filter, only the values it wants changed. Each is laid over
 * the sound it starts from and the whole goes through the rack's own clamp,
 * so nothing it writes can reach the engine out of range. What the card
 * lists as changed is read off the two profiles, never taken from its words.
 */

/**
 * The filters a draft may change. Not the source level (the Normalizer is
 * "separate from presets"), not the Room (the head and the bass management
 * are the listener's), not Crossfade, Game mode or the surround switch.
 */
export const SOUND_FILTERS = [
  'denoise',
  'deEsser',
  'exciter',
  'bassForge',
  'eq',
  'knobEq',
  'bassPunch',
  'dimension',
  'dynamics',
  'maximizer',
  'master',
] as const;
export type TSoundFilter = (typeof SOUND_FILTERS)[number];

const BAND_TYPES = {
  peak: FilterTypeEnum.PK,
  low_shelf: FilterTypeEnum.LSC,
  high_shelf: FilterTypeEnum.HSC,
} as const;
type TBandWord = keyof typeof BAND_TYPES;
const bandWordOf = (type: FilterTypeEnum): TBandWord | undefined =>
  (Object.keys(BAND_TYPES) as TBandWord[]).find(
    (word) => BAND_TYPES[word] === type,
  );

/**
 * A setting that is one of a list of words. The rack's clamp would read an
 * unknown word as the list's first, and the card would then say nothing
 * changed where the assistant believes it chose a voice: it is refused by
 * name instead, with the words there are.
 */
const WORDS_OF: Partial<
  Record<TSoundFilter, Record<string, readonly string[]>>
> = {
  knobEq: { voice: KNOB_EQ_VOICES },
};

/** The first setting of `filter` given a word it does not have, if any. */
const unknownWord = (
  filter: TSoundFilter,
  value: unknown,
): string | undefined => {
  const lists = WORDS_OF[filter];
  if (!lists || !isRecord(value)) {
    return undefined;
  }
  const key = Object.keys(lists).find(
    (one) => !lists[one].includes(String(value[one])),
  );
  return key === undefined
    ? undefined
    : `${filter}.${key} is one of: ${lists[key].join(', ')}. It was given ${JSON.stringify(value[key])}.`;
};

/** The Curve takes fifteen bands on its page; a draft brings no more. */
export const SOUND_CURVE_BANDS_MAX = 15;
/** How far a draft's band may move: the page's own ±12 dB. */
export const SOUND_BAND_REACH_DB = 12;

/** The words a card's rows are said in, the member's language. */
export interface ISoundDraftWords {
  on: string;
  off: string;
  none: string;
  band(index: number): string;
  bandType(type: TBandWord): string;
  filter(filter: TSoundFilter): string;
}

export type TSoundDraftMade =
  | {
      ok: true;
      profile: ISoundProfile;
      rows: ISoundDraftRow[];
      basis: TSoundBasis;
    }
  | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const MINUS = String.fromCharCode(0x2212);

/** A number as a readout says it: one decimal, a real minus, a plus on a gain. */
const said = (value: number, signed: boolean): string => {
  const fixed = Math.abs(value).toFixed(Math.abs(value) >= 100 ? 0 : 1);
  if (value < 0) {
    return `${MINUS}${fixed}`;
  }
  return signed && value > 0 ? `+${fixed}` : fixed;
};

const hertz = (value: number): string =>
  value >= 1000
    ? `${Math.round(value / 100) / 10} kHz`
    : `${Math.round(value)} Hz`;

/** `driveDb` as "Drive", `releaseMs` as "Release": a setting's own name. */
const settingName = (key: string): string => {
  const words = key
    .replace(/(Db|Hz|Ms|Lufs|Dbtp|Percent)$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

type TLaid = { ok: true; value: unknown } | { ok: false; reason: string };

/** `patch` laid over `base`: only settings that exist, each of its own kind. */
const layOver = (base: unknown, patch: unknown, where: string): TLaid => {
  if (!isRecord(base) || !isRecord(patch)) {
    return { ok: false, reason: `${where} takes an object of its settings.` };
  }
  const next: Record<string, unknown> = { ...base };
  const keys = Object.keys(patch);
  for (let index = 0; index < keys.length; index += 1) {
    const key = keys[index];
    const had = base[key];
    const given = patch[key];
    if (!(key in base) || key === 'presetId' || key === 'isolate') {
      return {
        ok: false,
        reason: `${where} has no setting "${key}". It has: ${Object.keys(base)
          .filter((one) => one !== 'presetId' && one !== 'isolate')
          .join(', ')}.`,
      };
    }
    if (isRecord(had)) {
      const inner = layOver(had, given, `${where}.${key}`);
      if (!inner.ok) {
        return inner;
      }
      next[key] = inner.value;
    } else if (Array.isArray(had)) {
      return {
        ok: false,
        reason: `${where}.${key} is a list and cannot be changed from here.`,
      };
    } else if (typeof had !== typeof given || given === null) {
      return {
        ok: false,
        reason: `${where}.${key} is a ${typeof had}; it was given ${JSON.stringify(given)}.`,
      };
    } else {
      next[key] = given;
    }
  }
  return { ok: true, value: next };
};

const curveOf = (
  raw: unknown,
): { ok: true; curve: IEqSettings; whys: (string | undefined)[] } | TLaid => {
  if (!Array.isArray(raw) || raw.length > SOUND_CURVE_BANDS_MAX) {
    return {
      ok: false,
      reason: `curve is a list of at most ${SOUND_CURVE_BANDS_MAX} bands.`,
    };
  }
  const whys: (string | undefined)[] = [];
  const bands: IEqSettings['bands'][number][] = [];
  for (let index = 0; index < raw.length; index += 1) {
    const band: unknown = raw[index];
    const type =
      isRecord(band) && typeof band.type === 'string'
        ? BAND_TYPES[band.type as TBandWord]
        : undefined;
    if (
      !isRecord(band) ||
      type === undefined ||
      typeof band.hz !== 'number' ||
      typeof band.db !== 'number' ||
      !Number.isFinite(band.hz) ||
      !Number.isFinite(band.db)
    ) {
      return {
        ok: false,
        reason: `curve[${index}] needs type (peak, low_shelf or high_shelf), hz and db.`,
      };
    }
    if (Math.abs(band.db) > SOUND_BAND_REACH_DB) {
      return {
        ok: false,
        reason: `curve[${index}] moves ${band.db} dB; a band moves ${SOUND_BAND_REACH_DB} dB at most.`,
      };
    }
    bands.push({
      enabled: true,
      type,
      frequency: band.hz,
      gainDb: band.db,
      quality:
        typeof band.q === 'number' && Number.isFinite(band.q) ? band.q : 0.7,
      dynamic: false,
      thresholdDb: -24,
    });
    whys.push(typeof band.why === 'string' ? band.why : undefined);
  }
  const curve = portableDspCurve({
    ...DSP_DEFAULTS.eq,
    enabled: true,
    presetId: '',
    bands,
  });
  return curve
    ? { ok: true, curve, whys }
    : { ok: false, reason: 'curve could not be read.' };
};

/** A band as the same band across two curves: its shape at its frequency. */
const bandKey = (band: IEqSettings['bands'][number]): string =>
  `${band.type}@${Math.round(band.frequency)}`;

/**
 * What a draft did to the Curve, band by band. A band is the same band where
 * it has the same shape at the same frequency, wherever it stands in the
 * list: read by place, a draft of nine bands over a curve of fifteen listed
 * sixteen changes for the five it made.
 */
const curveRows = (
  before: IEqSettings | undefined,
  after: IEqSettings | undefined,
  whys: readonly (string | undefined)[],
  words: ISoundDraftWords,
): ISoundDraftRow[] => {
  const was = before?.bands.filter((band) => band.enabled) ?? [];
  const now = after?.bands.filter((band) => band.enabled) ?? [];
  const left = new Map(was.map((band, index) => [bandKey(band), index]));
  const row = (
    index: number,
    old: IEqSettings['bands'][number] | undefined,
    next: IEqSettings['bands'][number] | undefined,
    why?: string,
  ): ISoundDraftRow => {
    const shown = next ?? old;
    const type = shown ? bandWordOf(shown.type as FilterTypeEnum) : undefined;
    return {
      what: words.band(index + 1),
      ...(shown
        ? {
            detail: `${type ? words.bandType(type) : shown.type} · ${hertz(shown.frequency)}`,
          }
        : {}),
      from: old ? said(old.gainDb, true) : words.none,
      to: next ? said(next.gainDb, true) : words.none,
      // A band that was not there came from nothing: 0 dB.
      down: next === undefined || next.gainDb < (old?.gainDb ?? 0),
      ...(why ? { why } : {}),
    };
  };
  const rows = now.flatMap((next, index) => {
    const at = left.get(bandKey(next));
    const old = at === undefined ? undefined : was[at];
    left.delete(bandKey(next));
    const same =
      old !== undefined &&
      Math.abs(old.gainDb - next.gainDb) < 0.05 &&
      Math.abs(old.quality - next.quality) < 0.005;
    return same ? [] : [row(index, old, next, whys[index])];
  });
  // What the draft took out, named by where it stood.
  return [
    ...rows,
    ...[...left.values()].map((at) => row(at, was[at], undefined)),
  ];
};

const valueRows = (
  what: string,
  before: unknown,
  after: unknown,
  words: ISoundDraftWords,
  path = '',
): ISoundDraftRow[] => {
  if (!isRecord(before) || !isRecord(after)) {
    return [];
  }
  return Object.keys(after).flatMap((key): ISoundDraftRow[] => {
    const old = before[key];
    const next = after[key];
    const name = path ? `${path} · ${settingName(key)}` : settingName(key);
    if (isRecord(next)) {
      return valueRows(what, old, next, words, name);
    }
    if (old === next || Array.isArray(next) || key === 'presetId') {
      return [];
    }
    if (typeof next === 'boolean' && typeof old === 'boolean') {
      return [
        {
          what,
          ...(key === 'enabled' && !path ? {} : { detail: name }),
          from: old ? words.on : words.off,
          to: next ? words.on : words.off,
          down: !next,
        },
      ];
    }
    if (typeof next === 'number' && typeof old === 'number') {
      return Math.abs(next - old) < 1e-6
        ? []
        : [
            {
              what,
              detail: name,
              from: said(old, false),
              to: said(next, false),
              down: next < old,
            },
          ];
    }
    return [
      { what, detail: name, from: String(old), to: String(next), down: false },
    ];
  });
};

/** What differs between two profiles, as a draft card's rows. */
export const soundDraftRows = (
  before: { settings: IDspSettings; curve?: IEqSettings },
  after: { settings: IDspSettings; curve?: IEqSettings },
  words: ISoundDraftWords,
  whys: {
    bands?: readonly (string | undefined)[];
    filters?: Record<string, unknown>;
  } = {},
): ISoundDraftRow[] => [
  ...curveRows(before.curve, after.curve, whys.bands ?? [], words),
  ...SOUND_FILTERS.flatMap((filter) => {
    const rows = valueRows(
      words.filter(filter),
      before.settings[filter],
      after.settings[filter],
      words,
    );
    const why = whys.filters?.[filter];
    return rows.map((row, index) =>
      index === 0 && typeof why === 'string'
        ? { ...row, why: why.slice(0, 160) }
        : row,
    );
  }),
];

/**
 * The profile a draft asks for, over the sound it starts from.
 * `measured` and `heard` say what this chat has really measured: a draft
 * that claims a basis the chat has not got is told so, never taken at its
 * word.
 */
export const makeSoundDraft = (
  raw: unknown,
  start: { settings: IDspSettings; curve?: IEqSettings },
  has: { measured: boolean; heard: boolean },
  words: ISoundDraftWords,
): TSoundDraftMade => {
  if (!isRecord(raw)) {
    return { ok: false, reason: 'A draft is an object.' };
  }
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
  if (!name) {
    return { ok: false, reason: 'A draft needs a name.' };
  }
  const basis = (SOUND_BASES as readonly unknown[]).includes(raw.basis)
    ? (raw.basis as TSoundBasis)
    : undefined;
  if (!basis) {
    return {
      ok: false,
      reason: `A draft says its basis: ${SOUND_BASES.join(', ')}.`,
    };
  }
  if (basis === 'measured' && !has.measured) {
    return {
      ok: false,
      reason:
        'basis "measured" needs a measure_track of this conversation. Measure first, or say notes or knowledge.',
    };
  }
  if (basis === 'heard' && !has.heard) {
    return {
      ok: false,
      reason:
        'basis "heard" needs a listen_live of this conversation. Listen first, or say notes or knowledge.',
    };
  }

  let { curve } = start;
  let bandWhys: (string | undefined)[] = [];
  if (raw.curve !== undefined) {
    const read = curveOf(raw.curve);
    if (!read.ok) {
      return read;
    }
    if ('curve' in read) {
      curve = read.curve;
      bandWhys = read.whys;
    }
  }

  let { settings } = start;
  if (raw.filters !== undefined) {
    if (!isRecord(raw.filters)) {
      return { ok: false, reason: 'filters is an object, one entry a filter.' };
    }
    const names = Object.keys(raw.filters);
    for (let index = 0; index < names.length; index += 1) {
      const filter = names[index];
      if (!(SOUND_FILTERS as readonly string[]).includes(filter)) {
        return {
          ok: false,
          reason: `"${filter}" is not a filter a draft changes. They are: ${SOUND_FILTERS.join(', ')}.`,
        };
      }
      const laid = layOver(
        settings[filter as TSoundFilter],
        raw.filters[filter],
        filter,
      );
      if (!laid.ok) {
        return laid;
      }
      const wrong = unknownWord(filter as TSoundFilter, laid.value);
      if (wrong !== undefined) {
        return { ok: false, reason: wrong };
      }
      settings = { ...settings, [filter]: laid.value };
    }
  }
  const { modifiedFrom: _from, ...rest } = settings;
  const next = clampDspSettings({ ...rest, presetId: SOUND_DRAFT_ID });
  const profile: ISoundProfile = {
    name,
    settings: next,
    ...(curve ? { curve } : {}),
  };
  const rows = soundDraftRows(start, profile, words, {
    bands: bandWhys,
    ...(isRecord(raw.why) ? { filters: raw.why } : {}),
  });
  if (rows.length === 0) {
    return {
      ok: false,
      reason: 'This draft changes nothing: it is the sound it started from.',
    };
  }
  return { ok: true, profile, rows: rows.slice(0, 40), basis };
};
