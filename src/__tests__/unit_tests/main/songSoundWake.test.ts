/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A window let go while a song with no sound of its own plays is woken for
 * one that has one, whatever program plays it, and only for that one. Joined
 * to the real decision to let the page go (`main/windowUnload.ts`).
 */

import type { BrowserWindow } from 'electron';
import { buildSongIdentity } from '../../../common/songIdentity';
import {
  getDefaultSongSoundSettings,
  saveSongSound,
  type ISongSoundSettings,
} from '../../../common/songSoundMemory';
import {
  SONG_SOUND_CONSIDERED_CHANNEL,
  SONG_SOUND_PARTS_CHANNEL,
} from '../../../common/songSoundWindow';
import { registerSongSoundWake } from '../../../main/ipc/songSoundWake';
import { storedSoundIdentity } from '../../../main/songMemoryNames';
import type { ISystemMediaSnapshot } from '../../../main/systemMedia';
import { registerWindowPage } from '../../../main/windowPage';
import {
  createWindowUnload,
  followMainHolds,
  type IWindowUnload,
} from '../../../main/windowUnload';

type TListener = (event: { sender: unknown }, arg: unknown) => void;
const mockListeners = new Map<string, TListener>();
jest.mock('electron', () => ({
  ipcMain: {
    on: (channel: string, listener: TListener) =>
      mockListeners.set(channel, listener),
  },
  app: { getPath: () => '' },
}));

const reading = (
  title: string,
  isPlaying = true,
  positionMs = 0,
): ISystemMediaSnapshot => ({
  app: 'Spotify.exe',
  title,
  artist: 'Somebody',
  isPlaying,
  positionMs,
  durationMs: 200_000,
  canNext: true,
  canPrevious: true,
  canSeek: true,
  playing: isPlaying ? ['Spotify.exe'] : [],
  coverId: '',
});
const keyOf = (title: string): string =>
  buildSongIdentity('system', 'Spotify.exe', title, 'Somebody')?.key ?? '';

const withSoundFor = (title: string): ISongSoundSettings => {
  const identity = buildSongIdentity(
    'system',
    'Spotify.exe',
    title,
    'Somebody',
  );
  if (!identity) {
    throw new Error('no song');
  }
  return saveSongSound(
    getDefaultSongSoundSettings(),
    storedSoundIdentity(identity),
    'other',
    { presetId: 'none' },
    1,
    {},
  );
};

const contents = {};
const wake = jest.fn();
const unloaded = jest.fn();
let unload: IWindowUnload;
let heard: (snapshot: ISystemMediaSnapshot | undefined) => void;
let hasSound: ReturnType<typeof registerSongSoundWake>['hasSound'];

const say = (channel: string, value: unknown, sender: unknown = contents) =>
  mockListeners.get(channel)?.({ sender }, [value]);

beforeEach(() => {
  mockListeners.clear();
  registerWindowPage(contents, {
    wake,
    isAsleep: () => true,
  } as unknown as Parameters<typeof registerWindowPage>[1]);
  unload = createWindowUnload({ unload: unloaded, log: () => undefined });
  followMainHolds(unload);
  ({ heard, hasSound } = registerSongSoundWake({
    holder: { read: () => withSoundFor('Kept') },
    getMainWindow: () =>
      ({
        isDestroyed: () => false,
        webContents: contents,
      }) as unknown as BrowserWindow,
  }));
  say(SONG_SOUND_PARTS_CHANNEL, { songs: true, albums: true });
  unload.putAway(true);
  jest.clearAllMocks();
});

afterEach(() => {
  // Whatever a case left asked is let go of, as the next song does.
  heard(undefined);
  followMainHolds(undefined);
});

it('wakes the page for a song with a sound of its own, and for no other', () => {
  heard(reading('Plain'));
  expect(wake).not.toHaveBeenCalled();
  heard(reading('Kept'));
  expect(wake).toHaveBeenCalledTimes(1);
});

it('says of any song whether it has one, and of none with the part off', () => {
  const isKept = (title: string) => {
    const identity = buildSongIdentity(
      'system',
      'Spotify.exe',
      title,
      'Somebody',
    );
    return identity !== undefined && hasSound(identity);
  };
  expect(isKept('Kept')).toBe(true);
  expect(isKept('Plain')).toBe(false);
  say(SONG_SOUND_PARTS_CHANNEL, { songs: false, albums: true });
  expect(isKept('Kept')).toBe(false);
});

it('keeps the page until it has decided about that song', () => {
  heard(reading('Kept'));
  // The page's first word, before it has read what plays.
  unload.pageSaid([]);
  expect(unloaded).not.toHaveBeenCalled();
  say(SONG_SOUND_CONSIDERED_CHANNEL, keyOf('Another'));
  say(SONG_SOUND_CONSIDERED_CHANNEL, keyOf('Kept'), {});
  expect(unloaded).not.toHaveBeenCalled();
  say(SONG_SOUND_CONSIDERED_CHANNEL, keyOf('Kept'));
  expect(unloaded).toHaveBeenCalledTimes(1);
});

it('lets go of it when the song ends before the page has answered', () => {
  heard(reading('Kept'));
  unload.pageSaid([]);
  heard(reading('Plain'));
  expect(unloaded).toHaveBeenCalledTimes(1);
});

it('asks once a song, however many readings say it plays', () => {
  heard(reading('Kept', true, 0));
  heard(reading('Kept', true, 1000));
  say(SONG_SOUND_CONSIDERED_CHANNEL, keyOf('Kept'));
  heard(reading('Kept', true, 2000));
  expect(wake).toHaveBeenCalledTimes(1);
  // Paused, and started again: the page may have been let go meanwhile.
  heard(reading('Kept', false, 2000));
  heard(reading('Kept', true, 2000));
  expect(wake).toHaveBeenCalledTimes(2);
});

it('wakes for nothing with the part off, or switches it cannot read', () => {
  say(SONG_SOUND_PARTS_CHANNEL, { songs: false, albums: true });
  heard(reading('Kept'));
  say(SONG_SOUND_PARTS_CHANNEL, { songs: 'yes', albums: true });
  heard(reading('Kept'));
  expect(wake).not.toHaveBeenCalled();
  // The control: the same song, with the part on again, asked about anew.
  say(SONG_SOUND_PARTS_CHANNEL, { songs: true, albums: false });
  heard(reading('Kept'));
  expect(wake).toHaveBeenCalledTimes(1);
});
