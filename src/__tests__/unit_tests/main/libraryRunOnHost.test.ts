/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Library's queue carried from one song to the next with the window's
 * page let go, on main's own side of the native host: what the host is
 * really told, in what order, and what the page that comes back is answered.
 */

import type { BrowserWindow } from 'electron';
import {
  LIBRARY_LEFT_AT_CHANNEL,
  LIBRARY_PLAYS_ON_CHANNEL,
  PLAYING_DECK_CHANNEL,
} from '../../../common/libraryPlaysOn';
import type { ILibraryTrack } from '../../../common/library/types';
import {
  endPageOfDspHost,
  libraryLeftAt,
  registerDspHostIpc,
  tellDspHostOfSongs,
} from '../../../main/ipc/dspHost';
import registerLibraryLeft from '../../../main/libraryLeft';
import { registerWindowPage } from '../../../main/windowPage';

type THandler = (event: unknown, ...args: unknown[]) => unknown;
const mockHandlers = new Map<string, THandler>();
const mockListeners = new Map<string, THandler>();
jest.mock('electron', () => ({
  ipcMain: {
    handle: (channel: string, handler: THandler) =>
      mockHandlers.set(channel, handler),
    on: (channel: string, listener: THandler) =>
      mockListeners.set(channel, listener),
  },
  app: { getPath: () => 'C:/test' },
}));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../../../main/dspHost/hostPath', () => ({
  findDspHostExecutable: () => 'C:/test/FluidEQ-DSP.exe',
}));
jest.mock('../../../main/denoiseModel', () => ({
  isDenoiseModelPresent: () => false,
}));

/** Every order the host was given, and the deck it chose for each file. */
const mockTold: string[] = [];
let mockFrame: (frame: object) => void = () => undefined;
let mockDeck = 1;
jest.mock('../../../main/dspHost/supervisor', () => ({
  DspHostSupervisor: jest.fn((options: { onTelemetry: typeof mockFrame }) => {
    mockFrame = options.onTelemetry;
    const told =
      (name: string) =>
      async (...args: unknown[]) => {
        mockTold.push([name, ...args].join(' '));
        return true;
      };
    return {
      getState: () => 'ready',
      getHandshake: () => undefined,
      getPid: () => 1,
      getStderrTail: () => [],
      start: async () => undefined,
      stop: told('stop'),
      setRawSharing: async () => true,
      setPlaying: told('playing'),
      selectDeck: told('select'),
      crossfade: told('crossfade'),
      setCrossfadeTable: told('table'),
      seekDeck: told('seek'),
      loadDeckFor: async (purpose: string, path: string, seconds: number) => {
        mockTold.push(`${purpose} ${path} ${seconds}`);
        if (purpose === 'handoff') {
          mockDeck = 1 - mockDeck;
          return mockDeck;
        }
        return undefined;
      },
    };
  }),
}));

let mockFile: string | undefined;
jest.mock('fs', () => ({
  ...jest.requireActual<typeof import('fs')>('fs'),
  existsSync: () => mockFile !== undefined,
  readFileSync: () => mockFile,
  unlinkSync: () => {
    mockFile = undefined;
  },
}));
jest.mock('../../../main/atomicWrite', () => ({
  __esModule: true,
  default: (_file: string, contents: string) => {
    mockFile = contents;
  },
}));

const songNamed = (id: string, leadInMs = 0) =>
  ({
    id,
    path: `C:/Music/${id}.mp3`,
    kind: 'audio',
    isPlayable: true,
    normalization: {
      version: 3,
      integratedLufs: -12,
      maxShortTermLufs: -9,
      truePeakDbtp: -1,
      edges: { leadInMs, endMs: 200_000 },
    },
  }) as unknown as ILibraryTrack;
const songs = [songNamed('one'), songNamed('two', 1_500), songNamed('three')];

const page = { send: jest.fn(), isDestroyed: () => false };
const goOnTo = jest.fn(() => Promise.resolve());
let isAsleep = false;

const ask = (channel: string, ...args: unknown[]) =>
  mockHandlers.get(channel)?.({ sender: page }, ...args);
const frame = async (deckPositionSeconds: number) => {
  mockFrame({
    deckState: 1,
    deckPositionSeconds,
    deckDurationSeconds: 210,
    deviceGeneration: 2,
  });
  for (let turn = 0; turn < 20; turn += 1) {
    // eslint-disable-next-line no-await-in-loop -- one turn after another, on purpose
    await Promise.resolve();
  }
};

const keepLeft = (() => {
  tellDspHostOfSongs({
    foldTrimOf: () => undefined,
    songOf: (id) => songs.find((song) => song.id === id),
    measure: async () => false,
    played: () => undefined,
  });
  registerDspHostIpc({
    getMainWindow: () =>
      ({
        isDestroyed: () => false,
        isMinimized: () => true,
        isVisible: () => false,
        on: () => undefined,
        removeListener: () => undefined,
        webContents: page,
      }) as unknown as BrowserWindow,
    source: {
      goOnTo,
      now: () => ({
        version: 1,
        epoch: 7,
        libraryAudible: true,
        trackId: 'two',
      }),
    },
  });
  registerWindowPage(page, {
    isAsleep: () => isAsleep,
    wake: jest.fn(),
  } as unknown as Parameters<typeof registerWindowPage>[1]);
  return registerLibraryLeft('C:/test', libraryLeftAt);
})();

it('fades into the next song with the orders the page would give, and hands it to the page that comes back', async () => {
  // The page plays the first song, says what follows it, and goes.
  await ask('dsp-host-start');
  await ask('dsp-host-load-for', 'handoff', songs[0].path, 0);
  await ask('dsp-host-transport', 'select', 0, 0, 0);
  await ask('dsp-host-transport', 'play', 0, 0, 0);
  mockListeners.get(LIBRARY_PLAYS_ON_CHANNEL)?.({ sender: page }, [
    {
      path: songs[0].path,
      trackId: 'one',
      wakeAtSeconds: 167,
      next: ['two', 'three'],
      isRepeated: false,
      fade: { durationMs: 8_000, curve: 5, table: [0, 1], isEarly: true },
    },
  ]);
  await frame(20);
  isAsleep = true;
  mockTold.length = 0;
  await endPageOfDspHost();
  await frame(191.9);
  // The host stays, and nothing is asked of it before the fade is due.
  expect(mockTold).toEqual([]);

  await frame(192);
  expect(mockTold).toEqual([
    'table 0,1',
    `handoff ${songs[1].path} 1.5`,
    'crossfade 1 8000 5',
    `spare ${songs[2].path} 0`,
  ]);
  expect(goOnTo).not.toHaveBeenCalled();
  await frame(9.6);
  expect(goOnTo).toHaveBeenCalledWith('two', songs[1].normalization);

  // Closed now, FluidEQ would open on the song it was on, once.
  await frame(30);
  keepLeft();
  expect(await ask(LIBRARY_LEFT_AT_CHANNEL)).toEqual({
    trackId: 'two',
    steps: 1,
    positionMs: 30_000,
  });
  expect(await ask(LIBRARY_LEFT_AT_CHANNEL)).toBeUndefined();

  expect(await ask(PLAYING_DECK_CHANNEL)).toEqual({
    path: songs[1].path,
    deck: 1,
    positionSeconds: 30,
    isPlaying: true,
    deviceGeneration: 2,
    moved: {
      trackId: 'two',
      steps: 1,
      source: { version: 1, epoch: 7, libraryAudible: true, trackId: 'two' },
      heard: expect.objectContaining({ isCounted: false }),
    },
  });
  // The page's from here on: main moves nothing more.
  mockTold.length = 0;
  await frame(195);
  expect(mockTold).toEqual([]);
  expect(mockTold.some((order) => order.startsWith('stop'))).toBe(false);
});
