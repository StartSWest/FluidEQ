/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import {
  moveLibraryOrigin,
  renameLibraryOrigins,
} from './karaokeLibraryOrigin';
import { moveKaraokeSongHistory } from './karaokeScoreHistory';
import { noteKaraokeSongMove } from './karaokeSongMoves';
import { moveSongLanguage } from './songLanguageChoice';

/**
 * A song the tag editor wrote is a new file to the Karaoke, which knows songs
 * by their file's name, size and time. Main moves the Maker's draft and the
 * stems; the scores sung on it and its link to the Library are this window's,
 * and follow here. Held where the Library's player is, which is there while
 * tags are being written; the Karaoke may not be.
 */
const useKaraokeFollowsMoves = (): void => {
  useEffect(
    () =>
      window.electron.ipcRenderer.onKaraokeSongMoved?.(({ from, to }) => {
        moveKaraokeSongHistory(from, to);
        moveLibraryOrigin(from, to);
        moveSongLanguage(from, to);
        noteKaraokeSongMove(from, to);
      }),
    [],
  );
  useEffect(
    () =>
      window.electron.ipcRenderer.onLibraryTracksMoved(renameLibraryOrigins),
    [],
  );
};

export default useKaraokeFollowsMoves;
