/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain } from 'electron';
import { findDspHostExecutable } from '../dspHost/hostPath';
import type { ILibraryStore } from '../library/libraryStore';
import readTrackLevel from '../library/trackLevelReader';
import onWindowMessage from './windowMessages';

/**
 * A song measured for its level outside the window, by its Library id: the
 * songs the player folds and those too big to hand over (`measureTrack.ts` in
 * the renderer).
 *
 * One at a time, as the window measures: asking for another ends the reading
 * of the last one, so a list skipped through leaves one process behind it at
 * most. The window ends its own when the queue moves on, by the song it had
 * asked for, because by then another may have been asked for already.
 */
const registerLibraryTrackLevelIpc = (
  store: Pick<ILibraryStore, 'track'>,
): void => {
  let measuring: { trackId: string; controller: AbortController } | undefined;
  ipcMain.handle('library-track-level', async (_event, rawTrackId: unknown) => {
    const song =
      typeof rawTrackId === 'string' ? store.track(rawTrackId) : undefined;
    const executablePath = findDspHostExecutable();
    measuring?.controller.abort();
    measuring = undefined;
    if (song?.kind !== 'audio' || executablePath === undefined) {
      return undefined;
    }
    const mine = { trackId: song.id, controller: new AbortController() };
    measuring = mine;
    const level = await readTrackLevel(
      executablePath,
      song.path,
      mine.controller.signal,
    );
    if (measuring === mine) {
      measuring = undefined;
    }
    return level;
  });
  onWindowMessage('library-track-level-stop', (_event, args: unknown) => {
    const trackId = Array.isArray(args) ? args[0] : undefined;
    if (measuring !== undefined && measuring.trackId === trackId) {
      measuring.controller.abort();
    }
  });
};

export default registerLibraryTrackLevelIpc;
