/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useEffectEvent } from 'react';
import log from 'electron-log/renderer';
import type { IRecordPreset } from '../../common/recordPresets';
import type { ISongIdentity } from '../../common/songIdentity';
import { useNowPlayingIdentity } from '../audio/nowPlayingIdentity';
import { reconsiderSongSound } from '../audio/songSoundSession';
import {
  getSongSoundIndex,
  lookupSongSound,
  pickLibrarySongSounds,
  saveSongSound,
  setAlbumSound,
} from '../utils/songSoundApi';
import { takeRecordPresetsBeside } from './recordPresets';
import { recordNameParts } from '../../common/recordName';

/** A Library identity's key is the word and the song's own id. */
const LIBRARY_KEY = 'library:';

/**
 * Music that arrives with its sound. A song's own preset, and its album's,
 * are written beside the music (`common/recordPresets.ts`); on another
 * computer, or after a reinstall, FluidEQ's own folder knows nothing of
 * them. A Karaoke song's is written beside its file too, the Karaoke
 * playing files of its own (Tune with AI keeps one, `soundKeep.ts`). So
 * when a Library or Karaoke song starts, main is asked once for what stands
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
  const karaokeKey = identity?.source === 'karaoke' ? identity.key : undefined;
  /** Which song main is asked about, once per song. */
  const asked = trackId ?? karaokeKey;

  const give = useEffectEvent(
    async (taken: readonly IRecordPreset[], playing: ISongIdentity) => {
      if (playing.source === 'karaoke') {
        // The Karaoke's song alone stands beside it: given unless the song
        // has a sound of its own here already.
        const [preset] = taken;
        const { song } = await lookupSongSound(playing);
        if (preset && !song) {
          await saveSongSound(playing, { presetId: preset.id });
        }
        reconsiderSongSound();
        return;
      }
      const index = await getSongSoundIndex();
      await Promise.all(
        taken.map((preset) => {
          const pick = { presetId: preset.id };
          if (preset.record.kind === 'album') {
            const { key, name } = preset.record;
            if (index.albums.some((album) => album.key === key)) {
              return undefined;
            }
            const { title, artist } = recordNameParts(name);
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
    if (asked === undefined || !identity) {
      return;
    }
    // Given whatever plays by then: main answers a preset once, so one
    // taken for a song skipped past would otherwise never reach it.
    takeRecordPresetsBeside(trackId ?? { karaoke: asked })
      .then((taken) => (taken.length > 0 ? give(taken, identity) : undefined))
      .catch((error: unknown) =>
        log.error("A song's own preset could not be taken up", error),
      );
    // Once per song: the identity object is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by the song's id
  }, [asked]);

  return null;
};

export default RecordPresetsFollow;
