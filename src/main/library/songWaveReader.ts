/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { isSongWave } from '../../common/library/songWave';
import readWholeSong from './wholeSongReader';

/** The song's wave, or nothing for a file it could not read or was told to
 * leave. */
const readSongWave = async (
  executablePath: string,
  trackPath: string,
  signal: AbortSignal,
): Promise<Uint8Array | undefined> => {
  const bytes = await readWholeSong(
    executablePath,
    '--song-wave',
    trackPath,
    signal,
  );
  // A copy of its own: a Buffer this small can be a view onto a pool that
  // other data shares.
  const wave = bytes && new Uint8Array(bytes);
  return wave && isSongWave(wave) ? wave : undefined;
};

export default readSongWave;
