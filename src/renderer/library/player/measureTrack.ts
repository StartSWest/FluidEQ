/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { isFoldedSong } from '../../../common/library/normalization';
import type {
  ILibraryNormalizationAnalysis,
  ILibraryTrack,
} from '../../../common/library/types';
import {
  IAnalyzeInputOptions,
  analyzeInputTrack,
} from '../../dsp/inputNormalizer';

/**
 * How loud a song is as the player plays it, by whoever measures songs like it.
 *
 * One or two channels are measured here, from the bytes the player has asked
 * for anyway. The player's own program measures the others, a little of the
 * file at a time (`song_level.h`, whose readings of the same file are these):
 *
 * - a song with more channels, which it folds as it is played;
 * - a song main hands over no bytes of, because its file is above 96 MB: under
 *   three minutes of stereo at 96 kHz in 24 bits, and under a minute and a half
 *   of 7.1 at 48. Such a song was never measured, and nothing that levels songs
 *   could do anything for it (Ivan, 2026-12-25).
 */
const measureTrack = async (
  track: Pick<ILibraryTrack, 'id' | 'channels'>,
  bytes: ArrayBuffer | undefined,
  options: Omit<IAnalyzeInputOptions, 'measureNoise'>,
): Promise<ILibraryNormalizationAnalysis | undefined> => {
  if (bytes && !isFoldedSong(track.channels)) {
    return analyzeInputTrack(bytes, options);
  }
  const { signal, isCancelled, onProgress } = options;
  if (signal.aborted) {
    return undefined;
  }
  const { ipcRenderer } = window.electron;
  const stop = () => ipcRenderer.stopLibraryTrackLevel(track.id);
  signal.addEventListener('abort', stop, { once: true });
  try {
    const level = await ipcRenderer.libraryTrackLevel(track.id);
    if (level === undefined || signal.aborted || isCancelled()) {
      return undefined;
    }
    onProgress({ fraction: 1 });
    return level;
  } finally {
    signal.removeEventListener('abort', stop);
  }
};

export default measureTrack;
