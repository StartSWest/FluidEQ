/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { BrowserWindow } from 'electron';
import {
  buildSongIdentity,
  type ISongIdentity,
} from '../../common/songIdentity';
import {
  NO_SONG_SOUND_PARTS,
  parseConsideredSong,
  parseSongSoundParts,
  SONG_SOUND_CONSIDERED_CHANNEL,
  SONG_SOUND_PARTS_CHANNEL,
} from '../../common/songSoundWindow';
import { keptForSong } from '../songSoundLookup';
import type { ISongSoundHolder } from '../songSoundHolder';
import type { ISystemMediaSnapshot } from '../systemMedia';
import { wakeApp } from '../windowPage';
import { keepWindowPage } from '../windowUnload';
import onWindowMessage from './windowMessages';

export interface ISongSoundWakeDeps {
  holder: Pick<ISongSoundHolder, 'read'>;
  getMainWindow: () => BrowserWindow | null;
}

/**
 * A song of another program that has a sound of its own here, heard by main:
 * the window's page, let go while nothing it knew of had one, is woken to put
 * it on (`common/songSoundWindow.ts`), and is kept from then until it has
 * decided about the song. A page just woken says that nothing holds it before
 * it has read what plays, and would be let go again with the sound not on.
 *
 * Asked once for each song that starts, never of every reading: readings
 * come every second, and the page may well decide to put nothing on (its
 * editor on another output, a game's sound on), which is not to be asked of
 * it again a second later.
 *
 * The app's own players are not here: while one of them plays, the page is
 * there for it.
 */
export const registerSongSoundWake = ({
  holder,
  getMainWindow,
}: ISongSoundWakeDeps) => {
  let parts = NO_SONG_SOUND_PARTS;
  /** The song playing at the last reading, by its key. */
  let playing: string | undefined;
  let asked: { key: string; release: () => void } | undefined;

  const settle = () => {
    asked?.release();
    asked = undefined;
  };
  const isFromWindow = (sender: unknown): boolean =>
    sender === getMainWindow()?.webContents;

  onWindowMessage(SONG_SOUND_PARTS_CHANNEL, (event, arg: unknown) => {
    if (!isFromWindow(event.sender)) {
      return;
    }
    parts =
      parseSongSoundParts(Array.isArray(arg) ? arg[0] : undefined) ??
      NO_SONG_SOUND_PARTS;
    // Said by a page as it loads too, which has decided about nothing yet:
    // the song playing is asked about again at the next reading.
    playing = undefined;
  });

  onWindowMessage(SONG_SOUND_CONSIDERED_CHANNEL, (event, arg: unknown) => {
    const key = parseConsideredSong(Array.isArray(arg) ? arg[0] : undefined);
    if (isFromWindow(event.sender) && key !== undefined && key === asked?.key) {
      settle();
    }
  });

  /** Whether a song has a sound kept for it, or its album has, and it is on. */
  const hasSound = (identity: ISongIdentity): boolean => {
    if (!parts.songs && !parts.albums) {
      return false;
    }
    const { entry, album } = keptForSong(holder.read(), identity);
    return (
      (parts.songs && entry !== undefined) ||
      (parts.albums && album !== undefined)
    );
  };

  return {
    hasSound,
    /** Every reading of what the machine plays, before the window's. */
    heard: (snapshot: ISystemMediaSnapshot | undefined): void => {
      // The very identity the window gives it (`useSystemMediaSource.ts`).
      const identity = snapshot?.isPlaying
        ? buildSongIdentity(
            'system',
            snapshot.app,
            snapshot.title,
            snapshot.artist,
          )
        : undefined;
      if (identity?.key === playing) {
        return;
      }
      playing = identity?.key;
      settle();
      if (!identity) {
        return;
      }
      const window = getMainWindow();
      if (hasSound(identity) && window && !window.isDestroyed()) {
        asked = { key: identity.key, release: keepWindowPage('songs') };
        wakeApp(window.webContents);
      }
    },
  };
};
