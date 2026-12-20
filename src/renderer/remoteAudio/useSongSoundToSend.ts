/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import log from 'electron-log/renderer';
import ChannelEnum from '../../common/channels';
import { encodePresetShareCode } from '../../common/presetShare/presetShareCode';
import {
  type IRemoteSongSoundContent,
  type TRemoteSoundKind,
  remoteSongSoundKey,
} from '../../common/remoteSongSound';
import type { ISongIdentity } from '../../common/songIdentity';
import { type TSavedSound, isWholeSound } from '../../common/songSound';
import type { ISongSoundMatch } from '../../common/songSoundMemory';
import type { ISongSoundParts } from '../../common/songSoundRecorder';
import { useSongSoundParts } from '../audio/songSoundSession';
import { resolveDspPreset } from '../dsp/dspPresetCatalog';
import { DSP_PRESETS_CHANGED } from '../dsp/favouriteDspPresets';
import { findUserDspPreset } from '../dsp/userDspPresets';
import { readDspSettings } from '../dsp/store';
import { lookupSongSound } from '../utils/songSoundApi';

/**
 * What this computer sends with the song it plays (`remoteSongSound.ts`):
 * the sound its own Auto EQ plays for the song — the song's saved sound,
 * else its album's, under this computer's own switches — and, for a chain
 * of the listener's own making, the chain itself as a share code (Ivan,
 * 2026-12-09: "we need to transmit also the preset associated with the
 * album").
 *
 * Looked up once per song, and again only when what is kept changes
 * (`SONG_SOUNDS_CHANGED`), a switch moves, or a saved chain is edited — never
 * on the now-playing messages, which go out up to once a second.
 */
export interface ISongSoundToSend {
  /** The song it is for: a message about another song carries none. */
  identityKey: string;
  key: string;
  kind: TRemoteSoundKind;
  content: IRemoteSongSoundContent;
}

/** Which sound this computer's Auto EQ plays for the song, by its switches. */
export const soundToSend = (
  match: ISongSoundMatch,
  parts: ISongSoundParts,
): { saved: TSavedSound; kind: TRemoteSoundKind } | undefined => {
  if (parts.songs && match.song) {
    return { saved: match.song, kind: 'song' };
  }
  if (parts.albums && match.album) {
    return { saved: match.album.sound, kind: 'album' };
  }
  return undefined;
};

/**
 * The content as it travels: a factory chain, None and a rack with no name by
 * their ids, one of this computer's chains with itself beside its id. A
 * chain deleted since the sound was kept is what this computer plays too: a
 * whole sound's bands over whatever rack is on, and nothing for a preset
 * alone.
 */
export const contentToSend = async (
  saved: TSavedSound,
): Promise<IRemoteSongSoundContent | undefined> => {
  const own = findUserDspPreset(saved.presetId);
  if (own) {
    return {
      sound: saved,
      preset: await encodePresetShareCode(own.name, own.settings, own.curve),
    };
  }
  const { presetId } = saved;
  if (
    presetId === '' ||
    presetId === 'none' ||
    resolveDspPreset(presetId, readDspSettings())
  ) {
    return { sound: saved };
  }
  return isWholeSound(saved)
    ? { sound: { ...saved, presetId: '' } }
    : undefined;
};

/* --- what the Share Audio page says this computer sends --- */

let sending: ISongSoundToSend | undefined;
const viewers = new Set<() => void>();
const subscribe = (viewer: () => void): (() => void) => {
  viewers.add(viewer);
  return () => {
    viewers.delete(viewer);
  };
};
const publish = (next: ISongSoundToSend | undefined): void => {
  if (next === sending) {
    return;
  }
  sending = next;
  viewers.forEach((viewer) => viewer());
};
const readSending = (): ISongSoundToSend | undefined => sending;

/** The sound going out with this computer's song, for its row on the page. */
export const useSentSongSound = (): ISongSoundToSend | undefined =>
  useSyncExternalStore(subscribe, readSending, readSending);

/**
 * The sound to send with the song `identity` names, once its lookup and its
 * chain's code are in; nothing while they are not, for a song with none, or
 * for no song — which is what the caller passes while no computer is linked,
 * so nothing is looked up with nobody to send it to.
 */
const useSongSoundToSend = (
  identity: ISongIdentity | undefined,
): ISongSoundToSend | undefined => {
  const { songs, albums } = useSongSoundParts();
  const [found, setFound] = useState<ISongSoundToSend | undefined>(undefined);
  // What is kept, or a chain, changed: asked again — while there is a song
  // to ask about at all.
  const [asked, setAsked] = useState(0);
  const identityKey = identity?.key;
  const isAsking = identityKey !== undefined;
  useEffect(() => {
    if (!isAsking) {
      return undefined;
    }
    const again = () => setAsked((count) => count + 1);
    const unsubscribe = window.electron?.ipcRenderer.on(
      ChannelEnum.SONG_SOUNDS_CHANGED,
      again,
    );
    window.addEventListener(DSP_PRESETS_CHANGED, again);
    return () => {
      unsubscribe?.();
      window.removeEventListener(DSP_PRESETS_CHANGED, again);
    };
  }, [isAsking]);

  // Read through a ref: a new object naming the same song is not a new
  // question, and the key below is what says the song changed.
  const identityRef = useRef(identity);
  identityRef.current = identity;
  useEffect(() => {
    const asking = identityRef.current;
    if (!asking || identityKey === undefined) {
      setFound(undefined);
      return undefined;
    }
    // An answer about a song this computer has moved on from is dropped.
    let isCurrent = true;
    const answer = async (): Promise<ISongSoundToSend | undefined> => {
      const chosen = soundToSend(await lookupSongSound(asking), {
        songs,
        albums,
      });
      const content = chosen && (await contentToSend(chosen.saved));
      return chosen && content
        ? {
            identityKey,
            key: remoteSongSoundKey(content),
            kind: chosen.kind,
            content,
          }
        : undefined;
    };
    answer()
      .then((next) => {
        if (isCurrent) {
          setFound(next);
        }
        return undefined;
      })
      .catch((error: unknown) => {
        // The song goes out with its name alone, as it did before.
        log.error('The sound to send with a song could not be read', error);
        if (isCurrent) {
          setFound(undefined);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [identityKey, songs, albums, asked]);

  const current = found?.identityKey === identityKey ? found : undefined;
  useEffect(() => {
    publish(current);
  }, [current]);
  useEffect(() => () => publish(undefined), []);
  return current;
};

export default useSongSoundToSend;
