/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { spawn } from 'child_process';
import { EventEmitter } from 'events';
import { PassThrough } from 'stream';
import readSongWave from '../../../main/library/songWaveReader';
import waveBytes from '../../utils/songWaveBytes';

jest.mock('child_process', () => ({ spawn: jest.fn() }));

/** The host's process, as far as a reading sees it. */
class FakeHost extends EventEmitter {
  readonly stdin = new PassThrough();

  readonly stdout = new PassThrough();

  /** What it writes, and the code it leaves with. */
  end(bytes: Uint8Array, code: number) {
    this.stdout.on('end', () => this.emit('close', code));
    this.stdout.end(Buffer.from(bytes));
  }
}

const start = (signal = new AbortController().signal) => {
  const host = new FakeHost();
  (spawn as jest.Mock).mockReturnValue(host);
  const wave = readSongWave('host.exe', 'D:\\Music\\Björk\\Jóga.flac', signal);
  return { host, wave };
};

const WAVE = waveBytes({ lanes: [[[9, 4]]] });

describe('reading a song with a process of its own', () => {
  it('names the song on its stdin, as UTF-8, and takes the wave it writes', async () => {
    const { host, wave } = start();
    host.end(WAVE, 0);
    expect(Array.from((await wave) ?? [])).toEqual(Array.from(WAVE));
    expect(host.stdin.read().toString('utf8')).toBe(
      'D:\\Music\\Björk\\Jóga.flac',
    );
    const [path, args, options] = (spawn as jest.Mock).mock.calls[0];
    expect(path).toBe('host.exe');
    expect(args).toEqual(['--song-wave', '--parent-pid', String(process.pid)]);
    expect(options.windowsHide).toBe(true);
  });

  it('is nothing from a host that could not read it', async () => {
    const { host, wave } = start();
    host.end(new Uint8Array(0), 1);
    expect(await wave).toBeUndefined();
  });

  it('is nothing from a host built before it could', async () => {
    const { host, wave } = start();
    // It starts as itself, says hello and leaves when its stdin ends.
    host.end(new Uint8Array(112).fill(7), 0);
    expect(await wave).toBeUndefined();
  });

  it('is nothing when the process never starts or is ended', async () => {
    const { host, wave } = start();
    host.emit('error', new Error('ENOENT'));
    expect(await wave).toBeUndefined();
  });

  it('starts none for a song already given up', async () => {
    (spawn as jest.Mock).mockClear();
    const controller = new AbortController();
    controller.abort();
    expect(await start(controller.signal).wave).toBeUndefined();
    expect(spawn).not.toHaveBeenCalled();
  });
});
