/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The drive a file is on, and whether it is connected: what tells a song
 * deleted, which leaves a list, from one on a stick that is not plugged in,
 * which is waited for.
 *
 * A path's own root says it on Windows. On Linux that root is `/` for every
 * file, so the drive is the folder it is mounted on (`linux/linuxVolume.ts`).
 */

import fs from 'fs';
import path from 'path';
import { linuxVolumeAnswers, linuxVolumeOf } from './linux/linuxVolume';

/** The drive of `localPath`, spelled one way for every file on it. */
export const volumeOf = (localPath: string): string =>
  process.platform === 'linux'
    ? linuxVolumeOf(localPath)
    : path.parse(localPath).root.toLowerCase();

/** Resolves while `volume` is connected, rejects while it is not. */
export const volumeAnswers = async (volume: string): Promise<void> => {
  if (process.platform === 'linux') {
    await linuxVolumeAnswers(volume);
    return;
  }
  await fs.promises.stat(volume);
};
