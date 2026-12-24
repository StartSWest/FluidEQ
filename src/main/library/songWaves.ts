/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The wave of the song the player shows, and of no other.
 *
 * One song at a time. Asking for another ends the reading of the last one
 * there and then, and asking for none ends it for nobody: a list skipped
 * through leaves one process behind it at most, never one a song.
 */
import type { ILibraryTrack } from '../../common/library/types';
import type { ISongFile, ISongWaveStore } from './songWaveStore';

export interface ISongWavesDeps {
  track: (trackId: string) => ILibraryTrack | undefined;
  /** The file as it is now, or nothing when it is not there. */
  fileState: (
    trackPath: string,
  ) => Promise<Pick<ISongFile, 'sizeBytes' | 'mtimeMs'> | undefined>;
  read: (
    trackPath: string,
    signal: AbortSignal,
  ) => Promise<Uint8Array | undefined>;
  store: ISongWaveStore;
  now: () => number;
}

export interface ISongWaves {
  /**
   * The wave of this song, or nothing: a video, a file that is gone or cannot
   * be read, or a song given up for another while it was being read.
   */
  readonly show: (
    trackId: string | undefined,
  ) => Promise<Uint8Array | undefined>;
}

export const createSongWaves = ({
  track,
  fileState,
  read,
  store,
  now,
}: ISongWavesDeps): ISongWaves => {
  let shown:
    | {
        trackId: string;
        controller: AbortController;
        wave: Promise<Uint8Array | undefined>;
      }
    | undefined;

  const waveOf = async (
    trackId: string,
    signal: AbortSignal,
  ): Promise<Uint8Array | undefined> => {
    const song = track(trackId);
    if (song === undefined || song.kind !== 'audio') {
      return undefined;
    }
    const state = await fileState(song.path);
    if (state === undefined || signal.aborted) {
      return undefined;
    }
    const file = { trackId, ...state };
    const kept = store.find(file, now());
    if (kept !== undefined) {
      return kept;
    }
    const wave = await read(song.path, signal);
    if (wave !== undefined) {
      store.keep(file, wave, now());
    }
    return wave;
  };

  return {
    show: (trackId) => {
      if (trackId !== undefined && shown?.trackId === trackId) {
        return shown.wave;
      }
      shown?.controller.abort();
      if (trackId === undefined) {
        shown = undefined;
        return Promise.resolve(undefined);
      }
      const controller = new AbortController();
      const wave = waveOf(trackId, controller.signal);
      shown = { trackId, controller, wave };
      return wave;
    },
  };
};
