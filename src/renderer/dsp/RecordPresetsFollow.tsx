/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useEffectEvent } from 'react';
import log from 'electron-log/renderer';
import type { IRecordPreset } from '../../common/recordPresets';
import type { ISongIdentity } from '../../common/songIdentity';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import { reconsiderSongSound } from '../audio/songSoundSession';
import {
  getSongSoundIndex,
  pickLibrarySongSounds,
  setAlbumSound,
} from '../utils/songSoundApi';
import { takeRecordPresetsBeside } from './recordPresets';

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/** "Title — Artist" as a record's name was written, apart again. */
const SEPARATOR = ' — ';
const albumNameParts = (name: string): { title: string; artist: string } => {
  const at = name.lastIndexOf(SEPARATOR);
  return at < 0
    ? { title: name, artist: '' }
    : { title: name.slice(0, at), artist: name.slice(at + SEPARATOR.length) };
};

/**
 * Music that arrives with its sound. A song's own preset, and its album's,
 * are written beside the music (`common/recordPresets.ts`); on another
 * computer, or after a reinstall, FluidEQ's own folder knows nothing of
 * them. So when a Library song starts, main is asked once for what stands
 * beside it and is new here, and each preset found is given to its song or
 * album as Keep gave it where it was tuned - unless that song or album has
 * a sound here already, which is the member's later word and stays. Then
 * the playing song is looked up again, so it plays its own from this play
 * and not from the next.
 *
 * Draws nothing. One ask per song started; a preset already taken is not
 * answered again, so a sound the member has since forgotten stays forgotten.
 */
const RecordPresetsFollow = () => {
  const { identity } = useNowPlayingIdentity();
  const trackId =
    identity?.source === 'library' && identity.key.startsWith(LIBRARY_KEY)
      ? identity.key.slice(LIBRARY_KEY.length)
      : undefined;

  const give = useEffectEvent(
    async (taken: readonly IRecordPreset[], playing: ISongIdentity) => {
      const index = await getSongSoundIndex();
      await Promise.all(
        taken.map((preset) => {
          const pick = { presetId: preset.id };
          if (preset.record.kind === 'album') {
            const { key, name } = preset.record;
            if (index.albums.some((album) => album.key === key)) {
              return undefined;
            }
            const { title, artist } = albumNameParts(name);
            return setAlbumSound(key, title, artist, pick);
          }
          return index.songs.some((song) => song.trackId === preset.record.key)
            ? undefined
            : pickLibrarySongSounds([playing], pick);
        }),
      );
      reconsiderSongSound();
    },
  );

  useEffect(() => {
    if (trackId === undefined || !identity) {
      return;
    }
    // Given whatever plays by then: main answers a preset once, so one
    // taken for a song skipped past would otherwise never reach it.
    takeRecordPresetsBeside(trackId)
      .then((taken) => (taken.length > 0 ? give(taken, identity) : undefined))
      .catch((error: unknown) =>
        log.error("A song's own preset could not be taken up", error),
      );
    // Once per song: the identity object is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the song's id
  }, [trackId]);

  return null;
};

export default RecordPresetsFollow;
