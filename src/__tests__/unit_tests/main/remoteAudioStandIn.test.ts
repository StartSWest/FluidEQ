/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Share Audio's side of the window while the window's page is let go: what
 * plays here is told to the linked computers as the page tells it, and the
 * page is woken for what needs it and for nothing else.
 */

import type { ILibraryTrack } from '../../../common/library/types';
import type {
  ILanRemoteAudioSignal,
  TRemoteAudioSignal,
} from '../../../common/remoteAudio';
import {
  describeSystemForRemote,
  nowPlayingWireKey,
} from '../../../common/remoteNowPlaying';
import type { TSavedSound } from '../../../common/songSound';
import createRemoteAudioStandIn, {
  type IRemoteAudioStandIn,
} from '../../../main/remoteAudioStandIn';
import type { ISystemMediaSnapshot } from '../../../main/systemMedia';

const song = (
  over: Partial<ISystemMediaSnapshot> = {},
): ISystemMediaSnapshot => ({
  app: 'Chrome',
  title: 'A song',
  artist: 'Somebody',
  isPlaying: true,
  positionMs: 1200,
  durationMs: 200_000,
  canNext: false,
  canPrevious: false,
  canSeek: true,
  playing: ['Chrome'],
  coverId: '',
  ...over,
});
const theirs = (isPlaying: boolean) => ({
  title: 'Their song',
  isPlaying,
  positionMs: 0,
  durationMs: 1000,
  canNext: false,
  canPrevious: false,
  canStep: false,
  canStop: true,
});

let isAsleep = false;
let isSinglePlayer = false;
let isLibraryPlaying = false;
const paused = new Set<string>();
const unheard = new Set<string>();
const wake = jest.fn();
const deliver = jest.fn();
const send = jest.fn();
const pausePlayersHere = jest.fn();
let standIn: IRemoteAudioStandIn;

const says = (peerId: string, signal: TRemoteAudioSignal) =>
  standIn.heardSignal({ peerId, signal });
const links = (peerId: string) =>
  says(peerId, { kind: 'peer-ready', deviceName: peerId });
/** Who was told what, and whether as somebody's press. */
const told = () =>
  send.mock.calls.map(([{ peerId, signal }]: [ILanRemoteAudioSignal]) =>
    signal.kind === 'now-playing'
      ? [peerId, signal.playing?.isPlaying, signal.started === true]
      : [peerId, signal.kind],
  );

beforeEach(() => {
  isAsleep = false;
  isSinglePlayer = false;
  isLibraryPlaying = false;
  paused.clear();
  unheard.clear();
  jest.clearAllMocks();
  standIn = createRemoteAudioStandIn({
    isAsleep: () => isAsleep,
    wake,
    deliver,
    send,
    isHeard: (peerId) => !unheard.has(peerId),
    isPaused: (peerId) => paused.has(peerId),
    isSinglePlayer: () => isSinglePlayer,
    isLibraryPlaying: () => isLibraryPlaying,
    pausePlayersHere,
  });
});

describe('what plays here, told while the page sleeps', () => {
  it('is the page’s to tell while it is there', () => {
    links('desk');
    standIn.heardMedia(song());
    expect(send).not.toHaveBeenCalled();
    expect(standIn.isPlayingHere()).toBe(true);
  });

  it('goes on as it was, and is no press of anybody’s', () => {
    links('desk');
    standIn.heardMedia(song());
    isAsleep = true;
    standIn.heardMedia(song({ positionMs: 1300 }));
    // The same second again is nothing new to say.
    standIn.heardMedia(song({ positionMs: 1900 }));
    standIn.heardMedia(song({ positionMs: 2100 }));
    expect(told()).toEqual([
      ['desk', true, false],
      ['desk', true, false],
    ]);
  });

  it('says a press once, a pause, and that the player has closed', () => {
    links('desk');
    links('tv');
    isAsleep = true;
    standIn.heardMedia(song());
    standIn.heardMedia(song({ positionMs: 2000 }));
    standIn.heardMedia(song({ positionMs: 2000, isPlaying: false }));
    standIn.heardMedia(undefined);
    standIn.heardMedia(undefined);
    expect(told().filter(([peerId]) => peerId === 'desk')).toEqual([
      ['desk', true, true],
      ['desk', true, false],
      ['desk', false, false],
      ['desk', undefined, false],
    ]);
    expect(told()).toHaveLength(8);
  });

  it('takes a player gone from Windows’ list and back for the one that was playing', () => {
    links('desk');
    standIn.heardMedia(song());
    isAsleep = true;
    standIn.heardMedia(undefined);
    standIn.heardMedia(song());
    expect(told()).toEqual([
      ['desk', undefined, false],
      ['desk', true, false],
    ]);
  });

  it('leaves what the page said last standing while nothing of this plays', () => {
    links('desk');
    isAsleep = true;
    // A Library song paused is what the other computer shows; a player here
    // that is only paused too does not take its place.
    standIn.heardMedia(song({ isPlaying: false }));
    standIn.heardMedia(undefined);
    expect(send).not.toHaveBeenCalled();
  });

  it('tells a paused link nothing, and the song as it stands once it resumes', () => {
    links('desk');
    paused.add('desk');
    isAsleep = true;
    standIn.heardMedia(song());
    expect(send).not.toHaveBeenCalled();
    paused.clear();
    standIn.heardMedia(song({ positionMs: 1300 }));
    expect(told()).toEqual([['desk', true, false]]);
  });

  it('tells a computer that links while the page sleeps, and not one that has gone', () => {
    links('desk');
    isAsleep = true;
    standIn.heardMedia(song());
    links('tv');
    says('desk', { kind: 'stop' });
    send.mockClear();
    standIn.heardMedia(song({ positionMs: 1300 }));
    expect(told()).toEqual([['tv', true, false]]);
  });
});

describe('the Library playing on with the page let go', () => {
  const track = (over: Partial<ILibraryTrack> = {}) =>
    ({
      id: 'one',
      title: 'Ours',
      artist: 'Us',
      album: 'An album',
      kind: 'audio',
      ...over,
    }) as ILibraryTrack;
  const ours = {
    title: 'Ours',
    subtitle: 'Us',
    artist: 'Us',
    library: { album: 'An album' },
    isPlaying: true,
    durationMs: 200_000,
    canNext: true,
    canPrevious: true,
    canStep: true,
    canStop: false,
  };
  const plays = (positionMs: number, over: Partial<ILibraryTrack> = {}) =>
    standIn.heardLibrary(track(over), positionMs, 200_000);
  const sent = () =>
    send.mock.calls.map(([message]: [ILanRemoteAudioSignal]) => message);

  beforeEach(() => {
    links('desk');
    isLibraryPlaying = true;
  });

  it('is told second by second, and never as a press', () => {
    plays(61_000);
    expect(send).not.toHaveBeenCalled();
    isAsleep = true;
    plays(62_100);
    plays(62_900);
    plays(63_050);
    expect(sent()).toEqual(
      [62_100, 63_050].map((positionMs) => ({
        peerId: 'desk',
        signal: { kind: 'now-playing', playing: { ...ours, positionMs } },
      })),
    );
  });

  it('is told of the next song as it begins, without the page', () => {
    isAsleep = true;
    plays(3_000);
    // At the very second the one before was last told at.
    plays(3_000, { id: 'two', title: 'The next', album: undefined });
    expect(sent()[1]).toEqual({
      peerId: 'desk',
      signal: {
        kind: 'now-playing',
        playing: {
          ...ours,
          title: 'The next',
          library: {},
          positionMs: 3_000,
        },
      },
    });
    expect(wake).not.toHaveBeenCalled();
  });

  it('is told to a computer that links meanwhile, and to one that resumes', () => {
    isAsleep = true;
    paused.add('desk');
    plays(1_000);
    expect(send).not.toHaveBeenCalled();
    paused.clear();
    links('tv');
    plays(2_000);
    expect(told()).toEqual([
      ['desk', true, false],
      ['tv', true, false],
    ]);
  });

  it('keeps the sound the page sent with its song, whole only to a computer that has not had it, and drops it with the song', () => {
    const sound = { key: 'k', kind: 'album' } as const;
    const whole = {
      ...sound,
      told: { sound: { presetId: 'warm' } as TSavedSound },
    };
    const pageSays = (over: object) =>
      standIn.pageSaid({
        peerId: 'desk',
        signal: {
          kind: 'now-playing',
          playing: { ...ours, positionMs: 0 },
          ...over,
        },
      });
    pageSays({ sound: whole });
    pageSays({ sound });
    isAsleep = true;
    links('tv');
    plays(1_000);
    plays(2_000);
    plays(3_000, { id: 'two' });
    expect(
      sent().map(({ peerId, signal }) => [
        peerId,
        signal.kind === 'now-playing' && signal.sound,
      ]),
    ).toEqual([
      ['desk', sound],
      ['tv', whole],
      ['desk', sound],
      ['tv', sound],
      ['desk', undefined],
      ['tv', undefined],
    ]);
  });

  it('is what is told of two that play, as on the page’s own bar', () => {
    isAsleep = true;
    standIn.heardMedia(song());
    expect(send).not.toHaveBeenCalled();
    // The control: the same player, once the Library has stopped.
    isLibraryPlaying = false;
    standIn.heardMedia(song({ positionMs: 3_000 }));
    expect(told()).toEqual([['desk', true, false]]);
  });
});

describe('what the page is woken for', () => {
  beforeEach(() => {
    links('desk');
    isAsleep = true;
  });

  it('gives everything to a page that is there', () => {
    isAsleep = false;
    expect(says('desk', { kind: 'now-playing', playing: theirs(true) })).toBe(
      true,
    );
    expect(says('desk', { kind: 'transport', command: 'toggle' })).toBe(true);
    expect(wake).not.toHaveBeenCalled();
    expect(deliver).not.toHaveBeenCalled();
  });

  it('is a song starting there that is heard here, once', () => {
    expect(says('desk', { kind: 'now-playing', playing: theirs(false) })).toBe(
      false,
    );
    expect(wake).not.toHaveBeenCalled();
    says('desk', { kind: 'now-playing', playing: theirs(true) });
    says('desk', { kind: 'now-playing', playing: theirs(true) });
    expect(wake).toHaveBeenCalledTimes(1);
    expect(deliver).not.toHaveBeenCalled();
  });

  it('is not a song that is not heard here, until it is', () => {
    unheard.add('desk');
    says('desk', { kind: 'now-playing', playing: theirs(true) });
    expect(wake).not.toHaveBeenCalled();
    // "Play it here" back on arrives as what the other computer now does.
    unheard.clear();
    says('desk', { kind: 'stream-mode', mode: 'video' });
    expect(wake).toHaveBeenCalledTimes(1);
  });

  it('is a press there, which pauses what plays here at once under one player at a time', () => {
    const press = {
      kind: 'now-playing',
      playing: theirs(true),
      started: true,
    } as const;
    says('desk', press);
    expect(deliver).toHaveBeenCalledWith({ peerId: 'desk', signal: press });
    expect(pausePlayersHere).not.toHaveBeenCalled();
    isSinglePlayer = true;
    says('desk', press);
    expect(pausePlayersHere).toHaveBeenCalledTimes(1);
    // The control: one not heard here is no player here.
    unheard.add('desk');
    says('desk', press);
    expect(pausePlayersHere).toHaveBeenCalledTimes(1);
  });

  it('is a press on this computer’s player and the one-player switch, and neither over a paused link', () => {
    const press = { kind: 'transport', command: 'toggle' } as const;
    const change = { kind: 'now-playing', singlePlayer: true } as const;
    paused.add('desk');
    says('desk', press);
    says('desk', change);
    expect(deliver).not.toHaveBeenCalled();
    paused.clear();
    says('desk', press);
    says('desk', change);
    expect(deliver.mock.calls.map(([{ signal }]) => signal)).toEqual([
      press,
      change,
    ]);
  });
});

it('describes nothing for a player with no title, and two different songs apart', () => {
  expect(describeSystemForRemote(song({ title: '  ' }))).toBeUndefined();
  expect(nowPlayingWireKey(undefined)).toBe('');
  expect(nowPlayingWireKey(describeSystemForRemote(song()))).not.toBe(
    nowPlayingWireKey(describeSystemForRemote(song({ title: 'Another' }))),
  );
});
