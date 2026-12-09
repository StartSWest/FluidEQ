/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILinkedSongSound } from 'common/remoteSongSound';
import type { ISongIdentity } from 'common/songIdentity';
import type { ILinkedSoundMatch } from 'common/songSoundRecorder';
import { rememberLinkedPreset } from '../dsp/linkedPresets';

/**
 * The sound the linked computer on this computer's bar sent with its song
 * (`remoteSongSound.ts`), for Auto EQ to weigh beside this computer's own
 * (`matched` in `songSoundMatched.ts`).
 *
 * One at a time, as the bar has room for one remote song: set beside the
 * song's identity where the bar's remote source is set
 * (`useRemoteNowPlayingSource`), and cleared with it — so a link paused,
 * unlinked or dropped, a computer that stops sending and a song over there
 * that changes all take the sound away at the moment they take the song,
 * and Auto EQ hands the listener's own back as it does for any song.
 *
 * Keyed by the song's identity: a lookup's answer about one song never
 * picks up the sound sent with another.
 */
interface ILent {
  identityKey: string;
  match: ILinkedSoundMatch;
}

let lent: ILent | undefined;
const listeners = new Set<(identityKeys: readonly string[]) => void>();

/**
 * The linked computer's sound for the song it plays here, or nothing.
 * `from` is that computer's name; `albumTitle` the album it tagged the song
 * with, for an album's sound.
 */
export const lendLinkedSound = (
  identity: ISongIdentity | undefined,
  sound: ILinkedSongSound | undefined,
  from: string,
  albumTitle?: string,
): void => {
  const next: ILent | undefined =
    identity && sound
      ? {
          identityKey: identity.key,
          match: {
            key: sound.key,
            kind: sound.kind,
            sound: sound.sound,
            from,
            ...(albumTitle ? { albumTitle } : {}),
          },
        }
      : undefined;
  if (
    next?.identityKey === lent?.identityKey &&
    next?.match.key === lent?.match.key &&
    next?.match.from === lent?.match.from &&
    next?.match.albumTitle === lent?.match.albumTitle
  ) {
    return;
  }
  // Findable before anything asks for it by its id.
  if (sound?.preset) {
    rememberLinkedPreset(sound.preset);
  }
  // Only the song still named is asked about again. The one before is
  // ending — another song named, or none — and Auto EQ hands its sound back
  // as that song ends: asked about again first, it would hand the
  // listener's own back a moment ahead of the next song's sound, a third
  // sound between two.
  const touched = identity ? [identity.key] : [];
  lent = next;
  listeners.forEach((listener) => listener(touched));
};

/** What the linked computer sent with the song of this key, if anything. */
export const linkedSoundFor = (
  identityKey: string,
): ILinkedSoundMatch | undefined =>
  lent?.identityKey === identityKey ? lent.match : undefined;

/** Told the identities whose linked sound came, changed or went. */
export const onLinkedSoundChange = (
  listener: (identityKeys: readonly string[]) => void,
): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Between isolated sessions (tests). */
export const resetLinkedSongSound = (): void => {
  lent = undefined;
};
