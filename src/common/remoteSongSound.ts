/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IPortableDspChain } from './dsp/dspChainPresetFile';
import { DSP_PRESETS } from './dsp/presets';
import {
  SHARE_CODE_MAX,
  readPresetShareCode,
} from './presetShare/presetShareCode';
import { type TSavedSound, isWholeSound, toSavedSound } from './songSound';
import { USER_DSP_PRESET_PREFIX } from './userPresetsFile';

/**
 * The sound a song plays with on the computer sending it, told to the
 * computers it is linked with (Ivan, 2026-12-09: "if that song doesnt exists
 * in the other pc it wont have that so we need to transmit also the preset
 * associated with the album and if the preset exists there it sets there").
 *
 * The song's name travels on every now-playing message, and a listener
 * whose own Library has the song finds its own sounds for it by name
 * (`remoteSongIdentity`). One whose Library does not had nothing to go on;
 * this is what the sender's own Auto EQ plays for the song — the song's
 * saved sound, else its album's — so the listener can play it too.
 *
 * WHAT TRAVELS IS THE SOUND, NOT ITS NAME. A preset id names a factory chain
 * on every FluidEQ, and travels as the id; anything else — a chain the
 * sender saved, the preset of a saved EQ — means nothing on the other
 * computer, so the chain goes with it as a share code (`FQP1.`, the form a
 * preset is posted to a forum in: `presetShareCode.ts`), and the bands and
 * Tone of a whole sound go as they are.
 *
 * ONCE PER SOUND, NOT PER MESSAGE. The now-playing message goes out up to
 * once a second while a song plays. Each carries the sound's `key` and its
 * kind; the content (`told`) rides only the first message that names a key
 * to each computer, and the listener keeps what it was told by key
 * (`linkedSoundBook.ts`). The key is the content's own fingerprint, so the
 * next song of the same album names the same key and sends nothing new.
 *
 * NOTHING HERE IS TRUSTED. The transport checks every field of a message
 * and refuses the whole packet for one it does not like — which closes the
 * link — so it does not look at this one at all (`isRemoteAudioSignal`).
 * The window reads it with `readRemoteSongSound`, which bounds and clamps
 * every part where it would be stored or played anyway, and drops a sound
 * that does not read whole without touching the song it came with. A
 * FluidEQ from before this ignores the field.
 */

/** Whose sound it is on the sender: the song's own, or its album's. */
export type TRemoteSoundKind = 'song' | 'album';

/** The content, as it travels the first time its key is named. */
export interface IRemoteSongSoundContent {
  sound: TSavedSound;
  /** The sender's own chain, as a share code; absent for a factory one,
   * None, or a whole sound with no named rack. */
  preset?: string;
}

/** What rides a now-playing message. */
export interface IRemoteSongSoundWire {
  key: string;
  kind: TRemoteSoundKind;
  told?: IRemoteSongSoundContent;
}

/** A chain the sender saved, as this computer can play it while lent. */
export interface ILinkedPreset extends IPortableDspChain {
  /** Where this computer's pickers find it (`linkedPresetIdOf`). */
  id: string;
}

/** A sound a linked computer sent with its song, read and bounded. */
export interface ILinkedSongSound {
  key: string;
  kind: TRemoteSoundKind;
  /** Its `presetId` is the lent chain's id where a chain came with it. */
  sound: TSavedSound;
  preset?: ILinkedPreset;
}

/** A key as the sender makes them: its content's fingerprint. */
const KEY_PATTERN = /^[0-9a-z]{1,32}$/;

/** The share code's prefix and version, over its longest payload. */
const PRESET_TEXT_MAX = SHARE_CODE_MAX + 16;

/** The two moduli and bases of the fingerprint: primes under 2^31, so every
 * step stays an exact integer in a double. */
const FINGERPRINT_STEPS: ReadonlyArray<[number, number]> = [
  [2147483647, 131],
  [2147483629, 257],
];

/**
 * A fingerprint of a text, the same on every computer: two polynomial hashes
 * over its UTF-16 units, about 62 bits together. It tells two sounds apart
 * for a cache that is never more than a few entries long, and names a lent
 * chain by its content, so the same chain told twice is one chain.
 */
export const textFingerprint = (text: string): string =>
  FINGERPRINT_STEPS.map(([modulus, base]) => {
    let hash = 0;
    for (let index = 0; index < text.length; index += 1) {
      hash = (hash * base + text.charCodeAt(index)) % modulus;
    }
    return hash.toString(36);
  }).join('');

/**
 * Where a lent chain is found: among the listener's own chains' ids, so that
 * keeping it for a song (`adoptLinkedPreset`) keeps it under the same id and
 * nothing that names it has to change.
 */
export const linkedPresetIdOf = (presetText: string): string =>
  `${USER_DSP_PRESET_PREFIX}linked-${textFingerprint(presetText)}`;

/** The key a content travels under. */
export const remoteSongSoundKey = (content: IRemoteSongSoundContent): string =>
  textFingerprint(JSON.stringify(content));

/** A preset id every FluidEQ plays as itself: None, a rack left as found,
 * or a factory chain. */
const travelsAsId = (presetId: string): boolean =>
  presetId === '' ||
  presetId === 'none' ||
  DSP_PRESETS.some((preset) => preset.id === presetId);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The part of the field a listener can check at once: its key, its kind, and
 * the content still unread. Undefined for anything else, which is no sound.
 */
export const readRemoteSongSoundRef = (
  value: unknown,
): { key: string; kind: TRemoteSoundKind; told?: unknown } | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { key, kind, told } = value;
  if (
    typeof key !== 'string' ||
    !KEY_PATTERN.test(key) ||
    (kind !== 'song' && kind !== 'album')
  ) {
    return undefined;
  }
  return { key, kind, ...(told === undefined ? {} : { told }) };
};

/**
 * A content as a listener may play it, or nothing.
 *
 * The bands and Tone through the same reading every stored song sound goes
 * through (`toSavedSound`: at most `MAX_NUM_FILTERS` bands, every gain,
 * frequency and Q clamped, every band whole or none). A chain through the
 * share code's own reading (`readPresetShareCode`: capped before it is
 * unpacked, the rack clamped by `clampDspSettings`, the curve by
 * `clampPresetCurve`, a stage's own profile only by a factory name). A
 * preset id with no chain beside it plays only where it names the same
 * thing here; a whole sound naming one that does not keeps its bands and
 * leaves the rack as it finds it, and a preset alone is no sound at all.
 */
export const readRemoteSongSound = async (
  key: string,
  kind: TRemoteSoundKind,
  told: unknown,
): Promise<ILinkedSongSound | undefined> => {
  if (!isRecord(told)) {
    return undefined;
  }
  const sound = toSavedSound(told.sound);
  if (!sound) {
    return undefined;
  }
  const { preset: text } = told;
  if (text === undefined) {
    if (travelsAsId(sound.presetId)) {
      return { key, kind, sound };
    }
    return isWholeSound(sound)
      ? { key, kind, sound: { ...sound, presetId: '' } }
      : undefined;
  }
  if (typeof text !== 'string' || text.length > PRESET_TEXT_MAX) {
    return undefined;
  }
  const read = await readPresetShareCode(text);
  if (!read.ok) {
    return undefined;
  }
  const id = linkedPresetIdOf(text);
  return {
    key,
    kind,
    sound: { ...sound, presetId: id },
    preset: { ...read.preset, id },
  };
};
