/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A Library song that plays on with the window's page let go: the host stays
 * for it, and the page is had back in time for its end, or at once for
 * anything else that happens to it.
 */

import {
  parseLibraryPlaysOn,
  ROOM_TO_COME_BACK_MS,
  wakeAtMs,
} from '../../../common/libraryPlaysOn';
import createLibraryPlaysOn, {
  type ILibraryPlaysOnKeeper,
} from '../../../main/libraryPlaysOn';

const PATH = 'C:\\Music\\A song.mp3';
let isAsleep = false;
let isHostPlaying = true;
let heardPath: string | undefined = PATH;
const wake = jest.fn();
let keeper: ILibraryPlaysOnKeeper;

const at = (deckPositionSeconds: number, over: object = {}) =>
  keeper.heardFrame({
    deckState: 1,
    deckPositionSeconds,
    deviceGeneration: 2,
    ...over,
  });

beforeEach(() => {
  isAsleep = false;
  isHostPlaying = true;
  heardPath = PATH;
  wake.mockReset();
  keeper = createLibraryPlaysOn({
    isHostPlaying: () => isHostPlaying,
    heardPath: () => heardPath,
    isAsleep: () => isAsleep,
    wake,
    log: () => undefined,
  });
  keeper.pageSaid({ path: PATH, wakeAtSeconds: 200 });
  at(50);
  isAsleep = true;
});

it('keeps the host for the very song the page said, while it plays', () => {
  expect(keeper.goesOn()).toBe(true);
  heardPath = 'C:\\Music\\Another.mp3';
  expect(keeper.goesOn()).toBe(false);
  heardPath = PATH;
  isHostPlaying = false;
  expect(keeper.goesOn()).toBe(false);
  isHostPlaying = true;
  keeper.pageSaid(null);
  expect(keeper.goesOn()).toBe(false);
});

it('has the page back a while before the end, once', () => {
  at(100);
  at(199.9);
  expect(wake).not.toHaveBeenCalled();
  at(200);
  at(200.1);
  expect(wake).toHaveBeenCalledTimes(1);
});

it.each([
  ['the output opened anew', { deviceGeneration: 3 }],
  ['the song at its end', { deckState: 2 }],
  ['its deck empty', { deckState: 0 }],
])('has it back at once for %s', (_what, over) => {
  at(60, over);
  expect(wake).toHaveBeenCalledTimes(1);
});

it('has it back when the host has gone, and only a page that sleeps', () => {
  isAsleep = false;
  keeper.stopped('its host is not there');
  at(220);
  expect(wake).not.toHaveBeenCalled();
  isAsleep = true;
  keeper.stopped('its host is not there');
  expect(wake).toHaveBeenCalledTimes(1);
});

it('has it back for each song it sleeps through', () => {
  at(200);
  keeper.pageSaid(null);
  keeper.pageSaid({ path: PATH, wakeAtSeconds: 300 });
  at(200);
  expect(wake).toHaveBeenCalledTimes(1);
  at(300);
  expect(wake).toHaveBeenCalledTimes(2);
});

it('wants the page before the fade and before the music’s own end', () => {
  const room = ROOM_TO_COME_BACK_MS;
  const song = { positionMs: 60_000, endMs: 240_000, crossfadeMs: 0 };
  expect(wakeAtMs(song)).toBe(240_000 - room);
  expect(wakeAtMs({ ...song, crossfadeMs: 8_000 })).toBe(232_000 - room);
  // Its first seconds, its last stretch, and one of no known length.
  expect(wakeAtMs({ ...song, positionMs: 2_000 })).toBeUndefined();
  expect(wakeAtMs({ ...song, positionMs: 175_000 })).toBeUndefined();
  expect(wakeAtMs({ ...song, endMs: Number.NaN })).toBeUndefined();
});

it('takes a file and a moment from the page, and nothing else', () => {
  expect(parseLibraryPlaysOn({ path: PATH, wakeAtSeconds: 3, x: 1 })).toEqual({
    path: PATH,
    wakeAtSeconds: 3,
  });
  [
    null,
    [],
    { path: '', wakeAtSeconds: 3 },
    { path: PATH },
    { path: PATH, wakeAtSeconds: Number.POSITIVE_INFINITY },
    { path: 4, wakeAtSeconds: 3 },
  ].forEach((raw) => expect(parseLibraryPlaysOn(raw)).toBeUndefined());
});
