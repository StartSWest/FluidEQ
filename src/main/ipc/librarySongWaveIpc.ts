/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain } from 'electron';
import fs from 'fs';
import { findDspHostExecutable } from '../dspHost/hostPath';
import type { ILibraryStore } from '../library/libraryStore';
import readSongWave from '../library/songWaveReader';
import { createSongWaveStore } from '../library/songWaveStore';
import { createSongWaves } from '../library/songWaves';

/**
 * The position bar's one question: the wave of the song it shows, by its
 * Library id, or of none, which gives up whatever was being read.
 */
const registerLibrarySongWaveIpc = (
  store: Pick<ILibraryStore, 'database' | 'track'>,
): void => {
  const waves = createSongWaves({
    track: store.track,
    fileState: async (trackPath) => {
      try {
        const stats = await fs.promises.stat(trackPath);
        return { sizeBytes: stats.size, mtimeMs: stats.mtimeMs };
      } catch {
        return undefined;
      }
    },
    read: async (trackPath, signal) => {
      const executablePath = findDspHostExecutable();
      return executablePath === undefined
        ? undefined
        : readSongWave(executablePath, trackPath, signal);
    },
    store: createSongWaveStore(store.database),
    now: Date.now,
  });
  ipcMain.handle('library-song-wave', async (_event, rawTrackId: unknown) => {
    try {
      return await waves.show(
        typeof rawTrackId === 'string' ? rawTrackId : undefined,
      );
    } catch (error) {
      // eslint-disable-next-line no-console -- this project's one sanctioned console sink; see libraryIndex.ts
      console.error('Could not read a song for its position bar', error);
      return undefined;
    }
  });
};

export default registerLibrarySongWaveIpc;
