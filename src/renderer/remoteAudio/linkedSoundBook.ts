/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  type ILinkedSongSound,
  readRemoteSongSound,
  readRemoteSongSoundRef,
} from '../../common/remoteSongSound';

/**
 * What each linked computer told this one about the sounds of its songs
 * (`remoteSongSound.ts`), kept by the key it named each by.
 *
 * A sound's content comes once, on the first message that names its key, and
 * every later message names the key alone; this is where the content waits
 * for those. Reading a content is a promise — a chain comes as a share code,
 * unpacked by a stream — so a message can arrive before the one before it is
 * read: the answer is given only while its key is still the one named last.
 *
 * Bounded: the last few keys per computer, which is more than the sender
 * ever counts on (it remembers only the last key it told each computer,
 * `soundForPeer`).
 */
const KEPT_PER_COMPUTER = 4;

export interface ILinkedSoundBook {
  /**
   * What one now-playing message says about its song's sound: the sound,
   * where its key is known; nothing for no sound, a key not known, or a
   * content still being read — which `settle` is given once it is.
   */
  hear(
    peerId: string,
    wire: unknown,
    settle: (sound: ILinkedSongSound | undefined) => void,
  ): ILinkedSongSound | undefined;
  /** Only these computers are linked: what the others told goes. */
  keepOnly(peerIds: Iterable<string>): void;
}

export const createLinkedSoundBook = (): ILinkedSoundBook => {
  const kept = new Map<string, Map<string, ILinkedSongSound>>();
  /** The key each computer named last, or none. */
  const named = new Map<string, string | undefined>();

  const keep = (peerId: string, sound: ILinkedSongSound) => {
    const book = kept.get(peerId) ?? new Map<string, ILinkedSongSound>();
    book.delete(sound.key);
    book.set(sound.key, sound);
    [...book.keys()]
      .slice(0, Math.max(0, book.size - KEPT_PER_COMPUTER))
      .forEach((key) => book.delete(key));
    kept.set(peerId, book);
  };

  return {
    hear(peerId, wire, settle) {
      const ref = readRemoteSongSoundRef(wire);
      named.set(peerId, ref?.key);
      if (!ref) {
        return undefined;
      }
      const known = kept.get(peerId)?.get(ref.key);
      // The same kind it was told with, or the sender filed it again under
      // the other: its content is the same either way.
      const asNamed =
        known && known.kind !== ref.kind ? { ...known, kind: ref.kind } : known;
      // Told again what it already holds — a reconnection — is read once.
      if (ref.told === undefined || asNamed) {
        return asNamed;
      }
      readRemoteSongSound(ref.key, ref.kind, ref.told)
        .then((sound) => {
          // Kept for a computer still linked, never one gone meanwhile.
          if (sound && named.has(peerId)) {
            keep(peerId, sound);
          }
          if (named.get(peerId) === ref.key) {
            settle(sound);
          }
          return undefined;
        })
        .catch(() => {
          // A content that cannot be read is no sound; the song plays on.
          if (named.get(peerId) === ref.key) {
            settle(undefined);
          }
        });
      return undefined;
    },
    keepOnly(peerIds) {
      const live = new Set(peerIds);
      [...named.keys()].forEach((peerId) => {
        if (!live.has(peerId)) {
          kept.delete(peerId);
          named.delete(peerId);
        }
      });
    },
  };
};
