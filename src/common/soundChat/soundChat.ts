/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  clampDspSettings,
  type IDspSettings,
  type IEqSettings,
} from '../dsp/chain';
import { portableDspCurve } from '../dsp/dspChainPresetFile';
import { USER_DSP_PRESET_PREFIX } from '../userPresetsFile';

/**
 * Tune with AI (Ivan, 2026-12-09: "the agents mesures and do the stuffs …
 * user specify song or artist references or genre or what ever"): the
 * Studio's chat on another brief and other tools. Where the scene chat
 * writes a scene's files, this one reads measurements of music and writes a
 * sound profile through the app.
 *
 * Kept out of `common/dsp`: any file there is in the DSP audit receipts'
 * fingerprint, and a new one costs a forty-minute re-render of both.
 */

/**
 * The sound chat's id among the chats, where a scene's chat has its
 * project's. No project can have it: a project's id is a folder's name.
 */
export const SOUND_CHAT_KEY = 'fluideq:sound';

/**
 * The draft being listened to, kept as a preset of the member's under an id
 * no saved preset has. A preset, so that everything that already follows a
 * chain - its curve in the main EQ, each output's own sound, a restart -
 * follows a draft the same way; left out of every list, so nothing reads as
 * saved before Keep.
 */
export const SOUND_DRAFT_ID = `${USER_DSP_PRESET_PREFIX}tune-draft`;

export const isSoundDraftId = (id: string | undefined): boolean =>
  id === SOUND_DRAFT_ID;

/** A rack's two names: the preset on it, and the one it was changed from. */
interface IRackNames {
  presetId: string;
  modifiedFrom?: string | undefined;
}

/**
 * The draft with the member's own hand on it. A rack changed by hand names
 * no preset and remembers the one it was (`rackEdited.ts`), so a draft the
 * member then tuned themselves stopped being the draft to everything that
 * asked by id: the chat took it for the sound from before, Keep went grey,
 * and the next draft took it as the sound to come back to (Ivan,
 * 2026-12-10: "AI did the preset ... but I went in and tuned it manually so
 * that is my final adjustment").
 */
export const isSoundDraftChanged = (rack: IRackNames): boolean =>
  rack.presetId === '' && isSoundDraftId(rack.modifiedFrom);

/** The draft is what plays: as the chat put it on, or changed by hand since. */
export const playsSoundDraft = (rack: IRackNames): boolean =>
  isSoundDraftId(rack.presetId) || isSoundDraftChanged(rack);

/** A profile as the chat keeps it: one file, so a version is one file. */
export interface ISoundProfile {
  name: string;
  settings: IDspSettings;
  curve?: IEqSettings;
  /**
   * The preset a draft is a changed version of, by its id; none on a new
   * preset. What lets the next song of an album set to that preset keep the
   * draft playing, the DSP page offer to update the preset with it, and a
   * kept copy take the preset's name.
   */
  tunedFrom?: string;
  /**
   * The record a draft was tuned for, "Title - Artist": it is named after
   * it, and kept as a preset under that name too, not its preset's (Ivan,
   * 2026-12-11: "it needs to name the media title and artist").
   */
  madeFor?: string;
}

/** The member's sound as it was before the chat's first draft. */
export interface ISoundBefore {
  settings: IDspSettings;
  /** The Preset layer as it played: its id, its strength and its curve. */
  layer: { profileId: string; intensity: number; curve?: IEqSettings };
}

/** What is playing after a draft or a Bring back, written beside the chat. */
export type TSoundKept =
  | { kind: 'draft'; profile: ISoundProfile; before: ISoundBefore }
  | { kind: 'before'; before: ISoundBefore };

export const SOUND_TOOLS = [
  'read_sound',
  'list_presets',
  'read_preset',
  'read_genre_notes',
  'find_tracks',
  'measure_track',
  'measure_album',
  'listen_live',
  'check_draft',
  'try_draft',
  'keep_as_preset',
  'bring_back',
] as const;
export type TSoundTool = (typeof SOUND_TOOLS)[number];

export const isSoundTool = (name: string): name is TSoundTool =>
  (SOUND_TOOLS as readonly string[]).includes(name);

/** Where a figure, or a draft's reasoning, came from. Said on every card. */
export const SOUND_BASES = ['measured', 'heard', 'notes', 'knowledge'] as const;
export type TSoundBasis = (typeof SOUND_BASES)[number];

/** The centres of the thirty-one third-octave bands a spectrum is told in. */
export const SOUND_BAND_HZ: readonly number[] = Array.from(
  { length: 31 },
  (_, index) => 20 * 2 ** (index / 3),
);

export interface ISoundFigures {
  /** Seconds of sound the figures are of. */
  seconds: number;
  /** Each third octave's level, dB relative to full scale. */
  spectrumDb: number[];
  integratedLufs?: number;
  maxShortTermLufs?: number;
  truePeakDbtp?: number;
  /** True peak over integrated loudness. */
  crestDb?: number;
  rangeLu?: number;
  /** The side's energy under the mid's, dB: how wide it is. */
  sideDb?: number;
}

/** A measurement, as its card in the chat draws it. */
export interface ISoundMeasureCard {
  card: 'measure';
  basis: 'measured' | 'heard';
  title: string;
  artist?: string;
  album?: string;
  figures: ISoundFigures;
  /** The same sound through the profile playing now, where it was rendered. */
  through?: ISoundFigures;
}

export interface ISoundDraftRow {
  /** What changed: a band of the Curve, or a filter. */
  what: string;
  detail?: string;
  from: string;
  to: string;
  why?: string;
  /** Whether it went down or off, for the row's ink. */
  down: boolean;
}

export interface ISoundDraftCheck {
  title: string;
  truePeakDbtp: number;
  /** True peak over loudness, as the draft leaves the song. */
  crestDb: number;
  /** Loudness against the profile from before, LU. */
  againstBeforeLu: number;
}

/** A draft put on, as its card in the chat draws it. */
export interface ISoundDraftCard {
  card: 'draft';
  name: string;
  basis: TSoundBasis;
  /** The chain it started from, by name. */
  from?: string;
  rows: ISoundDraftRow[];
  check?: ISoundDraftCheck;
  /** Under Equalizer APO the filters play in the Library player alone. */
  curveOnly: boolean;
  /**
   * The sound itself, whole: what makes each draft of a chat one the member
   * can put on again from its own card and choose between (Ivan,
   * 2026-12-09: "add link to tuned preset ... every time is a new
   * modification so user can load each modification"). Absent on a draft
   * that was only made and told, and on the cards of chats from before.
   */
  profile?: ISoundProfile;
}

export interface ISoundKeptCard {
  card: 'kept';
  name: string;
}

export type TSoundCard = ISoundMeasureCard | ISoundDraftCard | ISoundKeptCard;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const level = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const text = (value: unknown, most: number): string | undefined =>
  typeof value === 'string' && value.length > 0
    ? value.slice(0, most)
    : undefined;

const figuresOf = (raw: unknown): ISoundFigures | undefined => {
  if (!isRecord(raw) || !level(raw.seconds) || !Array.isArray(raw.spectrumDb)) {
    return undefined;
  }
  const spectrumDb = raw.spectrumDb.filter(level);
  if (spectrumDb.length !== SOUND_BAND_HZ.length) {
    return undefined;
  }
  const optional = (
    [
      'integratedLufs',
      'maxShortTermLufs',
      'truePeakDbtp',
      'crestDb',
      'rangeLu',
      'sideDb',
    ] as const
  ).reduce<Partial<ISoundFigures>>(
    (kept, key) => (level(raw[key]) ? { ...kept, [key]: raw[key] } : kept),
    {},
  );
  return { seconds: raw.seconds, spectrumDb, ...optional };
};

const rowOf = (raw: unknown): ISoundDraftRow | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const what = text(raw.what, 60);
  const from = text(raw.from, 40);
  const to = text(raw.to, 40);
  if (!what || !from || !to) {
    return undefined;
  }
  const detail = text(raw.detail, 60);
  const why = text(raw.why, 160);
  return {
    what,
    from,
    to,
    down: raw.down === true,
    ...(detail ? { detail } : {}),
    ...(why ? { why } : {}),
  };
};

const basisOf = (raw: unknown): TSoundBasis | undefined =>
  (SOUND_BASES as readonly unknown[]).includes(raw)
    ? (raw as TSoundBasis)
    : undefined;

/**
 * A card out of what a tool answered, or nothing. Read from the very words
 * the assistant was handed, so a card can only show the numbers it was given;
 * read field by field, so a chat file from anywhere draws nothing else.
 */
export const readSoundCard = (raw: unknown): TSoundCard | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  if (raw.card === 'measure') {
    const figures = figuresOf(raw.figures);
    const title = text(raw.title, 120);
    if (
      !figures ||
      !title ||
      (raw.basis !== 'measured' && raw.basis !== 'heard')
    ) {
      return undefined;
    }
    const artist = text(raw.artist, 120);
    const album = text(raw.album, 120);
    const through = figuresOf(raw.through);
    return {
      card: 'measure',
      basis: raw.basis,
      title,
      figures,
      ...(artist ? { artist } : {}),
      ...(album ? { album } : {}),
      ...(through ? { through } : {}),
    };
  }
  if (raw.card === 'draft') {
    const name = text(raw.name, 60);
    const basis = basisOf(raw.basis);
    if (!name || !basis || !Array.isArray(raw.rows)) {
      return undefined;
    }
    const from = text(raw.from, 60);
    const check = isRecord(raw.check) ? raw.check : undefined;
    // Read as a preset's file is read: through the rack's own clamp, so a
    // card from the chat's file can put on only a sound FluidEQ could play.
    const curve = isRecord(raw.profile)
      ? portableDspCurve(raw.profile.curve)
      : undefined;
    const profile: ISoundProfile | undefined =
      isRecord(raw.profile) && isRecord(raw.profile.settings)
        ? {
            name,
            settings: clampDspSettings(raw.profile.settings),
            ...(curve ? { curve } : {}),
            ...(typeof raw.profile.tunedFrom === 'string' &&
            raw.profile.tunedFrom.length <= 200
              ? { tunedFrom: raw.profile.tunedFrom }
              : {}),
            ...(typeof raw.profile.madeFor === 'string' &&
            raw.profile.madeFor.length <= 300
              ? { madeFor: raw.profile.madeFor }
              : {}),
          }
        : undefined;
    const checkTitle = check ? text(check.title, 120) : undefined;
    return {
      card: 'draft',
      name,
      basis,
      rows: raw.rows
        .slice(0, 40)
        .map(rowOf)
        .filter((row): row is ISoundDraftRow => row !== undefined),
      curveOnly: raw.curveOnly === true,
      ...(from ? { from } : {}),
      ...(profile ? { profile } : {}),
      ...(check &&
      checkTitle &&
      level(check.truePeakDbtp) &&
      level(check.crestDb) &&
      level(check.againstBeforeLu)
        ? {
            check: {
              title: checkTitle,
              truePeakDbtp: check.truePeakDbtp,
              crestDb: check.crestDb,
              againstBeforeLu: check.againstBeforeLu,
            },
          }
        : {}),
    };
  }
  if (raw.card === 'kept') {
    const name = text(raw.name, 60);
    return name ? { card: 'kept', name } : undefined;
  }
  return undefined;
};

/** The first card in a tool's answer, whose words are JSON. */
export const soundCardOfText = (words: string): TSoundCard | undefined => {
  // An answer is a card's own JSON or it has none; nothing else is tried.
  if (!words.startsWith('{') || words.length > 64_000) {
    return undefined;
  }
  try {
    return readSoundCard(JSON.parse(words));
  } catch {
    return undefined;
  }
};

/** Work only the window can do, asked of it for one of the chat's tools. */
export type TSoundAskWhat =
  | { what: 'read' }
  | { what: 'presets' }
  | { what: 'preset'; preset: string }
  | { what: 'genre'; genre: string }
  | {
      what: 'live';
      seconds: number;
      /** The pinned song this listening is for; refused when another plays. */
      song?: string;
    }
  | {
      what: 'draft';
      draft: unknown;
      measured: boolean;
      heard: boolean;
      /** Put on to be heard; without it the draft is only made and told. */
      apply: boolean;
      check?: ISoundDraftCheck;
    }
  | { what: 'playing' }
  | { what: 'keep'; name: string }
  | { what: 'apply'; kept: TSoundKept };

/**
 * An ask as the window gets it: the chat key of the tuning asking
 * (`soundChatKeys.ts`), since several tune at once and a draft is for its
 * own tuning's record.
 */
export type TSoundAsk = { id: number; chat: string } & TSoundAskWhat;

export type TSoundAnswer =
  { ok: true; value: unknown } | { ok: false; reason: string };

export const readSoundAnswer = (raw: unknown): TSoundAnswer =>
  isRecord(raw) && raw.ok === true
    ? { ok: true, value: raw.value }
    : {
        ok: false,
        reason:
          isRecord(raw) && typeof raw.reason === 'string'
            ? raw.reason.slice(0, 600)
            : 'FluidEQ could not do that.',
      };

/** How far a measurement has got, for its line in the chat. */
export interface ISoundProgress {
  /** Nothing is being measured when there is no title. */
  title?: string;
  done: number;
  total: number;
  /** The chat key of the tuning measuring; none from a main of before. */
  chat?: string;
}
