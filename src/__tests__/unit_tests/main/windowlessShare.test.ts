/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import type {
  ILanRemoteAudioSignal,
  IRemoteNowPlaying,
} from '../../../common/remoteAudio';
import {
  createWindowlessShare,
  type IWindowlessPeer,
} from '../../../main/shareAudio/windowlessShare';
import type { ISystemMediaSnapshot } from '../../../main/systemMedia';

/**
 * Share Audio with the window let go in the tray: what plays here told to
 * the linked computers, their presses carried out here, and one player at a
 * time across the wire — main's, by the window's rules, so a link no longer
 * keeps the whole window loaded. With no window the one player left is the
 * machine's own, from the media watcher: the Library plays from the page,
 * which holds the window while it does.
 */

const media = (
  isPlaying: boolean,
  positionMs = 30_000,
): ISystemMediaSnapshot => ({
  app: 'Spotify.exe',
  title: 'Tune',
  artist: 'Singer',
  isPlaying,
  positionMs,
  durationMs: 200_000,
  canNext: true,
  canPrevious: true,
  canSeek: true,
  playing: isPlaying ? ['Spotify.exe'] : [],
  coverId: '',
});

const theirSong = (isPlaying: boolean): IRemoteNowPlaying => ({
  title: 'Theirs',
  isPlaying,
  positionMs: 0,
  durationMs: 100_000,
  canNext: false,
  canPrevious: false,
  canStep: false,
  canStop: false,
});

const linkedPeer = (id: string, overrides: Partial<IWindowlessPeer> = {}) => ({
  id,
  paused: false,
  heardHere: true,
  joined: true,
  ...overrides,
});

const depsFor = (sent: ILanRemoteAudioSignal[], singlePlayer: boolean) => ({
  send: (message: ILanRemoteAudioSignal) => sent.push(message),
  system: jest.fn(),
  pauseOtherPlayers: jest.fn(),
  isSinglePlayer: () => singlePlayer,
  setSinglePlayer: jest.fn(),
});

const setUp = (singlePlayer = true) => {
  const sent: ILanRemoteAudioSignal[] = [];
  const deps = depsFor(sent, singlePlayer);
  const share = createWindowlessShare(deps);
  // The page was there and has just gone: this decides from here.
  share.pageSaid();
  share.pageLeft();
  const nowPlaying = () =>
    sent.filter(({ signal }) => signal.kind === 'now-playing');
  const pausesTo = () =>
    sent
      .filter(
        ({ signal }) =>
          signal.kind === 'transport' && signal.command === 'pause',
      )
      .map(({ peerId }) => peerId);
  return { share, deps, sent, nowPlaying, pausesTo };
};

describe('this computer’s player, told to the linked computers', () => {
  it('a song started here is a press, and pauses the computers playing here', () => {
    const { share, nowPlaying, pausesTo } = setUp();
    share.linked([linkedPeer('a'), linkedPeer('b')]);
    share.heard({
      peerId: 'a',
      signal: { kind: 'now-playing', playing: theirSong(true) },
    });

    share.systemSaid(media(true));

    const told = nowPlaying().filter(
      ({ signal }) =>
        signal.kind === 'now-playing' && signal.playing?.title === 'Tune',
    );
    expect(told.map(({ peerId }) => peerId)).toEqual(['a', 'b']);
    told.forEach(({ signal }) =>
      expect(signal).toMatchObject({ started: true }),
    );
    expect(pausesTo()).toEqual(['a']);
  });

  it('what was already playing when the page left is told, never as a press', () => {
    const sent: ILanRemoteAudioSignal[] = [];
    const share = createWindowlessShare(depsFor(sent, true));
    share.pageSaid();
    share.linked([linkedPeer('a')]);
    share.systemSaid(media(true));
    // The page decides while it is there.
    expect(sent).toHaveLength(0);

    share.pageLeft();
    expect(sent).toHaveLength(1);
    expect(sent[0].signal).toMatchObject({
      kind: 'now-playing',
      playing: { title: 'Tune', isPlaying: true },
    });
    expect(sent[0].signal).not.toHaveProperty('started');
  });

  it('says it again at most once a second, and to a paused link never', () => {
    const { share, nowPlaying } = setUp();
    share.linked([linkedPeer('a'), linkedPeer('p', { paused: true })]);
    share.systemSaid(media(true, 1_000));
    const before = nowPlaying().length;
    share.systemSaid(media(true, 1_400));
    expect(nowPlaying()).toHaveLength(before);
    share.systemSaid(media(true, 2_000));
    expect(nowPlaying()).toHaveLength(before + 1);
    expect(nowPlaying().some(({ peerId }) => peerId === 'p')).toBe(false);
  });
});

describe('a press on a linked computer', () => {
  it('stops the machine’s players, and pauses the others', () => {
    const { share, deps, pausesTo } = setUp();
    share.linked([linkedPeer('a'), linkedPeer('b')]);
    share.systemSaid(media(true));
    share.heard({
      peerId: 'b',
      signal: { kind: 'now-playing', playing: theirSong(true) },
    });

    share.heard({
      peerId: 'a',
      signal: { kind: 'now-playing', playing: theirSong(true), started: true },
    });

    expect(deps.pauseOtherPlayers).toHaveBeenCalled();
    expect(pausesTo()).toContain('b');
    expect(pausesTo()).not.toContain('a');
  });

  it('stops nothing with the one-player switch off', () => {
    // POSITIVE CONTROL for the case above: the same press, switch off.
    const { share, deps } = setUp(false);
    share.linked([linkedPeer('a')]);
    share.systemSaid(media(true));
    share.heard({
      peerId: 'a',
      signal: { kind: 'now-playing', playing: theirSong(true), started: true },
    });
    expect(deps.pauseOtherPlayers).not.toHaveBeenCalled();
  });

  it('stops nothing from a paused link, or while the page decides', () => {
    const { share, deps } = setUp();
    share.linked([linkedPeer('a', { paused: true })]);
    share.systemSaid(media(true));
    share.heard({
      peerId: 'a',
      signal: { kind: 'now-playing', playing: theirSong(true), started: true },
    });
    expect(deps.pauseOtherPlayers).not.toHaveBeenCalled();

    share.linked([linkedPeer('a')]);
    share.pageSaid();
    share.heard({
      peerId: 'a',
      signal: { kind: 'now-playing', playing: theirSong(true), started: true },
    });
    expect(deps.pauseOtherPlayers).not.toHaveBeenCalled();
  });

  it('on its bar is carried out on the player this computer describes', () => {
    const { share, deps } = setUp();
    share.linked([linkedPeer('a')]);
    share.systemSaid(media(true));

    share.heard({
      peerId: 'a',
      signal: { kind: 'transport', command: 'toggle' },
    });
    share.heard({
      peerId: 'a',
      signal: { kind: 'transport', command: 'next' },
    });
    share.heard({
      peerId: 'a',
      signal: { kind: 'transport', command: 'nudge', deltaMs: -5_000 },
    });
    share.heard({
      peerId: 'a',
      signal: { kind: 'transport', command: 'nudge', deltaMs: 600_000 },
    });
    expect(deps.system.mock.calls).toEqual([
      ['pause'],
      ['next'],
      ['seek', 25_000],
      // Never past the end.
      ['seek', 200_000],
    ]);
  });
});

describe('one player at a time, on sight', () => {
  it('a computer that joined this one is paused when it turns up playing over ours', () => {
    const { share, pausesTo } = setUp();
    share.linked([
      linkedPeer('joinedUs', { joined: false }),
      linkedPeer('weJoined', { joined: true }),
    ]);
    share.systemSaid(media(true));
    share.heard({
      peerId: 'joinedUs',
      signal: { kind: 'now-playing', playing: theirSong(true) },
    });
    share.heard({
      peerId: 'weJoined',
      signal: { kind: 'now-playing', playing: theirSong(true) },
    });
    expect(pausesTo()).toEqual(['joinedUs']);
  });
});

describe('the one-player switch, changed on a linked computer', () => {
  it('goes on to the others, never back, and waits once for the next page', () => {
    const { share, deps, nowPlaying } = setUp();
    share.linked([linkedPeer('a'), linkedPeer('b')]);
    share.heard({
      peerId: 'a',
      signal: {
        kind: 'now-playing',
        playing: theirSong(false),
        singlePlayer: false,
      },
    });
    expect(deps.setSinglePlayer).toHaveBeenCalledWith(false);
    const forwarded = nowPlaying().filter(
      ({ signal }) =>
        signal.kind === 'now-playing' && signal.singlePlayer === false,
    );
    expect(forwarded.map(({ peerId }) => peerId)).toEqual(['b']);
    expect(share.takeSwitchFromLink()).toEqual({ isOn: false, peerId: 'a' });
    expect(share.takeSwitchFromLink()).toBeUndefined();
  });
});
