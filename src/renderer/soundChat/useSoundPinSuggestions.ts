/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import { albumKey } from '../../common/library/grouping';
import type { ILibraryTrack } from '../../common/library/types';
import { albumPinId, type ISoundPin } from '../../common/soundChat/soundPins';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import { recordName } from '../../common/recordName';

/**
 * What is playing, offered first in each of the pin picker's lists (Ivan,
 * 2026-12-10: "can we show as a suggested item the current album or song
 * that is playing ... and so on when pinning"): the playing song's album,
 * its artist and its genre, each a pin of its own kind, so nobody has to
 * search for the record they are listening to. The song itself was already
 * first in the Library's list.
 *
 * A song playing from the Library is asked of the Library once, for its
 * album and genre; one another program plays has only the artist its player
 * names.
 */

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

export interface ISoundPinSuggestion {
  /** What the row reads. */
  title: string;
  pin: ISoundPin;
}

export type TSoundPinSuggestions = Partial<
  Record<'album' | 'artist' | 'genre', ISoundPinSuggestion>
>;

const useSoundPinSuggestions = (): TSoundPinSuggestions => {
  const { identity } = useNowPlayingIdentity();
  const trackId =
    identity?.source === 'library' && identity.key.startsWith(LIBRARY_KEY)
      ? identity.key.slice(LIBRARY_KEY.length)
      : undefined;
  const [track, setTrack] = useState<ILibraryTrack>();

  // The latest song asked only: a song that started since is another ask.
  useEffect(() => {
    if (trackId === undefined) {
      setTrack(undefined);
      return undefined;
    }
    let isLatest = true;
    window.electron?.ipcRenderer
      .queryLibrary?.({ type: 'tracks', ids: [trackId] })
      .then((found) => {
        if (isLatest) {
          setTrack(found[0]);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      isLatest = false;
    };
  }, [trackId]);

  const playing = track?.id === trackId ? track : undefined;
  const artist = playing?.artist ?? identity?.artist;
  const by = playing?.albumArtist ?? playing?.artist;
  return {
    ...(playing?.album
      ? {
          album: {
            title: recordName(playing.album, by),
            pin: {
              kind: 'album',
              name: recordName(playing.album, by),
              id: albumPinId(albumKey(playing)),
            },
          },
        }
      : {}),
    ...(artist
      ? { artist: { title: artist, pin: { kind: 'artist', name: artist } } }
      : {}),
    ...(playing?.genre
      ? {
          genre: {
            title: playing.genre,
            pin: { kind: 'genre', name: playing.genre },
          },
        }
      : {}),
  };
};

export default useSoundPinSuggestions;
