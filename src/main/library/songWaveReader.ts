/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * One song read from end to end by a process of its own (`FluidEQ-DSP
 * --song-wave`, native/dsp-host/src/song_wave.h), never by the one that is
 * playing. It takes itself under normal priority, answers with a few kilobytes
 * and leaves; the signal ends it at once, half-way through the file.
 */
import { spawn } from 'child_process';
import { isSongWave } from '../../common/library/songWave';

/** The song's wave, or nothing for a file it could not read or was told to
 * leave. */
const readSongWave = (
  executablePath: string,
  trackPath: string,
  signal: AbortSignal,
): Promise<Uint8Array | undefined> =>
  new Promise((resolve) => {
    if (signal.aborted) {
      resolve(undefined);
      return;
    }
    const child = spawn(
      executablePath,
      ['--song-wave', '--parent-pid', String(process.pid)],
      { signal, stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true },
    );
    const parts: Buffer[] = [];
    child.stdout.on('data', (part: Buffer) => parts.push(part));
    // Never started, or ended by the signal; `close` need not follow.
    child.once('error', () => resolve(undefined));
    child.once('close', (code) => {
      const bytes = Buffer.concat(parts);
      // A copy of its own: a Buffer this small can be a view onto a pool that
      // other data shares.
      const wave = new Uint8Array(bytes);
      resolve(code === 0 && isSongWave(wave) ? wave : undefined);
    });
    // A process that ends before it has read the path breaks this pipe, and
    // its `close` is the answer; unheard, the error would end the app.
    child.stdin.once('error', () => undefined);
    child.stdin.end(trackPath, 'utf8');
  });

export default readSongWave;
