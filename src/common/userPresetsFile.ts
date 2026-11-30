/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { IDspSettings, IEqSettings, clampDspSettings } from './dsp/chain';
import {
  portableDspChainSettings,
  portableDspCurve,
} from './dsp/dspChainPresetFile';
import { isSharedPresetId } from './presetShare/sharedPresetLink';

/**
 * The listener's own presets: a curve for the main EQ and a rack for the DSP
 * page each, under a name of their own (EQ page, Preset tab, "Yours").
 *
 * Kept by main in `user-presets.json` in the app's data folder, written whole
 * and atomically on every change. They used to live in the window's own
 * storage, where a full or refused store failed the write without a word:
 * the preset showed as saved and was gone at the next start.
 */
export const USER_PRESETS_FILENAME = 'user-presets.json';
const USER_PRESETS_STORE_VERSION = 1;

/** Every preset of the listener's own carries this before its own part. */
export const USER_DSP_PRESET_PREFIX = 'user-chain:';
export const USER_DSP_PRESET_NAME_MAX = 40;
/**
 * A ceiling for a file that is read whole at every start: far past what
 * anyone keeps by hand, and short of a damaged or hostile file with a
 * hundred thousand entries.
 */
export const USER_PRESET_LIST_MAX = 500;

export interface IUserDspPreset {
  id: string;
  name: string;
  settings: IDspSettings;
  /**
   * The tone that plays in the main EQ, if any — without it a preset saved
   * from Pop would come back without Pop's tone. Presets saved before the
   * tone left the rack have none, and carry theirs in the rack's EQ.
   */
  curve?: IEqSettings;
  /**
   * The short link it came in by, or the one the listener shared it under:
   * what its stars and reviews are read by (premium 0128). An optional field
   * an older FluidEQ drops, which is all an older FluidEQ needs to do.
   */
  sharedId?: string;
  /**
   * The forum post it came from, or the one the listener posted it as: its
   * place in Community, and where its likes and reviews are read
   * (`presetCommunity.ts`). Dropped by an older FluidEQ, like `sharedId`.
   */
  forumPost?: IPresetForumPost;
}

/** A preset's post on the forum's Presets board. */
export interface IPresetForumPost {
  /** The discussion's number on GitHub. */
  post: number;
  /** The listener posted it: theirs to take out, show again or update. */
  own: boolean;
  /**
   * What the post's code was made of when the listener posted or last
   * updated it (`presetSound`): told apart from the preset's sound now, it
   * says the preset was edited since.
   */
  sound?: string;
  /** Taken out of Community by the listener: the post is closed. */
  out?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const SOUND = /^[0-9a-f]{8}$/;

/** A kept post, checked; or nothing for anything else. */
export const readPresetForumPost = (
  value: unknown,
): IPresetForumPost | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { post, own, sound, out } = value;
  if (
    typeof post !== 'number' ||
    !Number.isInteger(post) ||
    post <= 0 ||
    post > 1_000_000_000 ||
    typeof own !== 'boolean'
  ) {
    return undefined;
  }
  return {
    post,
    own,
    ...(typeof sound === 'string' && SOUND.test(sound) ? { sound } : {}),
    ...(out === true ? { out: true } : {}),
  };
};

/**
 * A short fingerprint of a share code (FNV-1a, 32 bits): enough to tell
 * whether a preset still sounds as its post does, and nothing to keep the
 * whole code twice for.
 */
export const presetSound = (code: string): string => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < code.length; index += 1) {
    // eslint-disable-next-line no-bitwise -- FNV-1a is defined on bits.
    hash ^= code.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  // eslint-disable-next-line no-bitwise -- unsigned, as the hash is written.
  return (hash >>> 0).toString(16).padStart(8, '0');
};

/**
 * Characters a name never keeps, because a preset's name can be a
 * stranger's (a shared code, a pasted post, a file): control characters, and
 * the invisible ones that change how the text around them is drawn — the
 * zero-width space, the direction marks, embeddings, overrides and isolates
 * (the right-to-left override alone makes a name read backwards), the word
 * joiner and the byte-order mark. The zero-width joiner and non-joiner
 * stay: Hindi and Persian spell words with them, and emoji sequences use
 * the joiner. Built from code points, because an escape written into this
 * file was once turned into the character itself by an editor.
 */
const INVISIBLE_IN_NAMES = new RegExp(
  `[${[
    // Tab to carriage return (0x09-0x0d) are left for the spaces' rule,
    // which makes them one space: a name on two lines becomes one line.
    [0x00, 0x08],
    [0x0e, 0x1f],
    [0x7f, 0x9f],
    [0x200b, 0x200b],
    [0x200e, 0x200f],
    [0x202a, 0x202e],
    [0x2060, 0x2064],
    [0x2066, 0x2069],
    [0xfeff, 0xfeff],
  ]
    .map(
      ([from, to]) => `${String.fromCharCode(from)}-${String.fromCharCode(to)}`,
    )
    .join('')}]`,
  'g',
);

/**
 * A stranger's line of text — a preset's name, who shared it — on one line
 * with none of the invisible characters above. They go first: JavaScript
 * counts the byte-order mark as a space, and it would otherwise stay as one.
 */
export const withoutInvisible = (text: string): string =>
  text.replace(INVISIBLE_IN_NAMES, '').replace(/\s+/g, ' ').trim();

/**
 * A name as it is kept: trimmed, one line, no longer than the field. Cut by
 * characters, not UTF-16 units, so an emoji at the fortieth place is kept or
 * dropped whole, never halved into a broken character — and counted as the
 * server's short links count it (char_length, premium 0116).
 */
export const cleanUserPresetName = (name: string): string =>
  Array.from(withoutInvisible(name))
    .slice(0, USER_DSP_PRESET_NAME_MAX)
    .join('')
    .trim();

const NUMBERED = / \((\d+)\)$/;

/**
 * A name none of `taken` has, compared without case as a reader scanning the
 * list would: the name itself, or the first free "Name (2)", "Name (3)"…
 * A name already numbered is numbered again from its stem, so a copy of
 * "Night (2)" is "Night (3)" and never "Night (2) (2)" — the rule the saved
 * rooms follow (`uniqueRoomName`).
 */
export const uniqueUserPresetName = (
  name: string,
  taken: readonly string[],
): string => {
  const clean = cleanUserPresetName(name);
  const used = new Set(taken.map((one) => one.trim().toLowerCase()));
  if (clean === '' || !used.has(clean.toLowerCase())) {
    return clean;
  }
  const stem = clean.replace(NUMBERED, '').trim();
  for (let n = 2; ; n += 1) {
    const suffix = ` (${n})`;
    const candidate = `${stem
      .slice(0, USER_DSP_PRESET_NAME_MAX - suffix.length)
      .trim()}${suffix}`;
    if (!used.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
};

/** One kept preset, checked and clamped as an import's would be, or nothing. */
export const readStoredUserPreset = (
  value: unknown,
): IUserDspPreset | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { id, name, settings } = value;
  if (
    typeof id !== 'string' ||
    !id.startsWith(USER_DSP_PRESET_PREFIX) ||
    id.length > 100 ||
    typeof name !== 'string' ||
    cleanUserPresetName(name) === '' ||
    !isRecord(settings)
  ) {
    return undefined;
  }
  const curve = portableDspCurve(value.curve);
  const { sharedId } = value;
  const forumPost = readPresetForumPost(value.forumPost);
  return {
    id,
    name: cleanUserPresetName(name),
    settings: portableDspChainSettings(clampDspSettings(settings)),
    ...(curve ? { curve } : {}),
    ...(isSharedPresetId(sharedId) ? { sharedId } : {}),
    ...(forumPost ? { forumPost } : {}),
  };
};

/**
 * A list read from anywhere — the file, the window's message, the window's
 * old storage — each entry checked, an entry that is no preset or repeats an
 * id left out, no more than the list holds.
 */
export const readUserPresetList = (value: unknown): IUserDspPreset[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  const ids = new Set<string>();
  return value
    .map(readStoredUserPreset)
    .filter((preset): preset is IUserDspPreset => {
      if (!preset || ids.has(preset.id)) {
        return false;
      }
      ids.add(preset.id);
      return true;
    })
    .slice(0, USER_PRESET_LIST_MAX);
};

/**
 * Whether a list the window sent may be kept: every entry a preset under its
 * own id and its own name, no more of them than the list holds. Anything
 * else is refused whole rather than tidied, because a tidied list is one the
 * window is not showing.
 */
export const isUserPresetListPayload = (
  value: unknown,
): value is IUserDspPreset[] =>
  Array.isArray(value) &&
  value.length <= USER_PRESET_LIST_MAX &&
  readUserPresetList(value).length === value.length &&
  value.every(
    (entry: unknown) =>
      isRecord(entry) &&
      typeof entry.name === 'string' &&
      entry.name === cleanUserPresetName(entry.name),
  );

export const toUserPresetStore = (presets: readonly IUserDspPreset[]): string =>
  `${JSON.stringify(
    {
      version: USER_PRESETS_STORE_VERSION,
      presets: presets.map(
        ({ id, name, settings, curve, sharedId, forumPost }) => ({
          id,
          name,
          settings,
          ...(curve ? { curve } : {}),
          ...(sharedId ? { sharedId } : {}),
          ...(forumPost ? { forumPost } : {}),
        }),
      ),
    },
    null,
    2,
  )}\n`;

/**
 * The kept list read back; or nothing at all for a file that is not this
 * store — damaged, or written by a newer FluidEQ — which main sets aside
 * rather than overwrite.
 */
export const fromUserPresetStore = (
  contents: string,
): IUserDspPreset[] | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    return undefined;
  }
  if (
    !isRecord(parsed) ||
    parsed.version !== USER_PRESETS_STORE_VERSION ||
    !Array.isArray(parsed.presets)
  ) {
    return undefined;
  }
  return readUserPresetList(parsed.presets);
};
