/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain } from 'electron';
import registerLibraryTrackLevelIpc from '../../../main/ipc/libraryTrackLevelIpc';
import readTrackLevel from '../../../main/library/trackLevelReader';
import type { ILibraryStore } from '../../../main/library/libraryStore';

jest.mock('electron', () => ({
  ipcMain: { handle: jest.fn(), on: jest.fn() },
}));
jest.mock('../../../main/dspHost/hostPath', () => ({
  findDspHostExecutable: () => 'host.exe',
}));
jest.mock('../../../main/library/trackLevelReader');

const read = readTrackLevel as jest.Mock;
const song = (id: string, kind = 'audio') => ({ id, kind, path: `${id}.wav` });

const register = () => {
  const songs = [song('one'), song('two'), song('film', 'video')];
  registerLibraryTrackLevelIpc({
    track: (id: string) => songs.find((entry) => entry.id === id),
  } as unknown as ILibraryStore);
  const handle = (ipcMain.handle as jest.Mock).mock.calls.find(
    ([channel]) => channel === 'library-track-level',
  )[1];
  const onStop = (ipcMain.on as jest.Mock).mock.calls.find(
    ([channel]) => channel === 'library-track-level-stop',
  )[1];
  return {
    ask: (id: unknown) => handle({}, id),
    stop: (id: string) => onStop({}, [id]),
  };
};

/** Songs being read, each until it is answered here. */
let reading: {
  path: string;
  signal: AbortSignal;
  answer: (v: unknown) => void;
}[];

beforeEach(() => {
  jest.clearAllMocks();
  reading = [];
  read.mockImplementation(
    (_host: string, path: string, signal: AbortSignal) =>
      new Promise((resolve) => {
        reading.push({ path, signal, answer: resolve });
      }),
  );
});

describe('measuring a song outside the window', () => {
  it('reads the file the Library knows by that id', async () => {
    const { ask } = register();
    const level = ask('one');
    expect(reading[0].path).toBe('one.wav');
    reading[0].answer({ version: 3 });
    expect(await level).toEqual({ version: 3 });
  });

  it('reads no video, and nothing it does not know', async () => {
    const { ask } = register();
    expect(await ask('film')).toBeUndefined();
    expect(await ask('elsewhere')).toBeUndefined();
    expect(await ask({ path: 'C:\\secret.wav' })).toBeUndefined();
    expect(reading).toHaveLength(0);
  });

  it('gives up the one it was reading for another', () => {
    const { ask } = register();
    ask('one');
    expect(reading[0].signal.aborted).toBe(false);
    ask('two');
    expect(reading[0].signal.aborted).toBe(true);
    expect(reading[1].signal.aborted).toBe(false);
  });

  it('is stopped only by whoever asked for the song being read', () => {
    const { ask, stop } = register();
    ask('one');
    ask('two');
    // The queue moved on: the first asker's stop comes after the second's ask.
    stop('one');
    expect(reading[1].signal.aborted).toBe(false);
    stop('two');
    expect(reading[1].signal.aborted).toBe(true);
  });
});
