/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Auto EQ on the listener, weighing the sound a linked computer sent with
 * its song (Ivan, 2026-12-09): it plays where the listener keeps nothing of
 * their own for the song or its album, the listener's own wins and says so,
 * and it is handed back like any song's sound — at the next song, and when
 * the song goes (the link paused, unlinked or dropped). Each case beside the
 * same steps without the linked computer's sound, or with the listener's.
 */

import { FilterTypeEnum } from 'common/constants';
import type { ISongSound, TSavedSound } from 'common/songSound';
import { type ISongIdentity, remoteSongIdentity } from 'common/songIdentity';
import {
  getInitialSongSoundState,
  type ILinkedSoundMatch,
  type ISongSoundState,
  reduceSongSound,
  type TSongSoundEffect,
  type TSongSoundEvent,
} from 'common/songSoundRecorder';

const mustBe = (identity: ISongIdentity | undefined): ISongIdentity => {
  if (!identity) {
    throw new Error('the fixture names no song');
  }
  return identity;
};

const sound = (presetId: string, gain = 0): ISongSound => ({
  presetId,
  filters: {
    band: {
      id: 'band',
      frequency: 1000,
      gain,
      quality: 1,
      type: FilterTypeEnum.PK,
    },
  },
});

/** The listener's own sound, as they left it. */
const own = sound('mine', 3);
const mean = mustBe(
  remoteSongIdentity('SWEST-YOGA', {
    title: 'Mean',
    artist: 'Lisa McHugh',
    library: { album: 'Wildfire', albumArtist: 'Lisa McHugh' },
  }),
);
const next = mustBe(
  remoteSongIdentity('SWEST-YOGA', {
    title: 'Hillbilly Girl',
    artist: 'Lisa McHugh',
    library: { album: 'Wildfire', albumArtist: 'Lisa McHugh' },
  }),
);

/** What SWEST-YOGA's Auto EQ plays for the album: a whole sound. */
const theirs = sound('user-chain:linked-k2', -4);
const linked = (
  kind: 'song' | 'album' = 'album',
  key = 'k2',
  played: TSavedSound = theirs,
): ILinkedSoundMatch => ({
  key,
  kind,
  sound: played,
  from: 'SWEST-YOGA',
  albumTitle: 'Wildfire',
});

const run = (
  state: ISongSoundState,
  steps: Array<[number, TSongSoundEvent]>,
): { state: ISongSoundState; effects: TSongSoundEffect[] } => {
  let current = state;
  const effects: TSongSoundEffect[] = [];
  steps.forEach(([now, event]) => {
    const [after, produced] = reduceSongSound(current, event, now);
    current = after;
    effects.push(...produced);
  });
  return { state: current, effects };
};
const applies = (effects: TSongSoundEffect[]) =>
  effects.filter((effect) => effect.kind === 'apply');
const notices = (effects: TSongSoundEffect[]) =>
  effects.filter((effect) => effect.kind === 'notice');

const listening = (parts = { songs: true, albums: true }): ISongSoundState => ({
  ...getInitialSongSoundState(parts),
  deviceId: 'main',
  live: own,
});

/** The song arrives, and main answers with what the listener keeps. */
const arrives = (
  answer: Omit<
    Extract<TSongSoundEvent, { kind: 'matched' }>,
    'kind' | 'identity'
  >,
  parts?: { songs: boolean; albums: boolean },
) =>
  run(listening(parts), [
    [0, { kind: 'nowPlaying', identity: mean, isPlaying: true }],
    [1, { kind: 'matched', identity: mean, ...answer }],
  ]);

/** Its sound landed, as the window reports it. */
const landed = (state: ISongSoundState) => {
  const { pending } = state;
  if (!pending) {
    throw new Error('nothing was put on');
  }
  return run(state, [
    [2, { kind: 'applied', asked: pending, landed: pending }],
  ]);
};

describe('a song whose sound the listener does not keep', () => {
  it('plays the sound its computer sent, lent, and says whose it is', () => {
    const { state, effects } = arrives({ linked: linked() });
    expect(applies(effects)).toEqual([
      { kind: 'apply', sound: theirs, isLent: true },
    ]);
    expect(state.session?.owner).toBe('linked');
    expect(notices(effects)).toEqual([
      {
        kind: 'notice',
        identity: mean,
        owner: 'linked',
        sound: theirs,
        albumTitle: 'Wildfire',
        linked: { from: 'SWEST-YOGA', kind: 'album', albumTitle: 'Wildfire' },
      },
    ]);
  });

  it('control: with nothing sent, the listener’s own plays and nothing is said', () => {
    const { state, effects } = arrives({});
    expect(applies(effects)).toEqual([]);
    expect(notices(effects)).toEqual([]);
    expect(state.session?.owner).toBeUndefined();
  });

  it('plays it under the switch a sound of its kind goes by here', () => {
    const off = arrives(
      { linked: linked('album') },
      { songs: true, albums: false },
    );
    expect(applies(off.effects)).toEqual([]);
    const songOn = arrives(
      { linked: linked('song') },
      { songs: true, albums: false },
    );
    expect(songOn.state.session?.owner).toBe('linked');
  });

  it('plays a preset alone over the listener’s own bands', () => {
    const { effects } = arrives({
      linked: linked('song', 'k3', { presetId: 'jazz' }),
    });
    expect(applies(effects)).toEqual([
      {
        kind: 'apply',
        sound: { ...own, presetId: 'jazz' },
        isLent: true,
        presetOnly: true,
      },
    ]);
  });
});

describe('a song the listener keeps a sound for', () => {
  it('plays the listener’s own song sound over the one sent, and says so', () => {
    const { state, effects } = arrives({
      song: sound('warm', 2),
      linked: linked('song'),
    });
    expect(state.session?.owner).toBe('song');
    expect(applies(effects)).toEqual([
      { kind: 'apply', sound: sound('warm', 2), isLent: true },
    ]);
    expect(notices(effects)).toEqual([
      expect.objectContaining({
        owner: 'song',
        linked: { from: 'SWEST-YOGA', kind: 'song', albumTitle: 'Wildfire' },
      }),
    ]);
  });

  it('plays the listener’s own album sound over the one sent', () => {
    const { state } = arrives({
      album: { sound: { presetId: 'jazz' }, title: 'Wildfire' },
      linked: linked('song'),
    });
    expect(state.session?.owner).toBe('album');
  });

  it('control: without a sound sent, the same notice names no other computer', () => {
    const { effects } = arrives({ song: sound('warm', 2) });
    expect(notices(effects)).toEqual([
      expect.not.objectContaining({ linked: expect.anything() }),
    ]);
  });

  it('says so once when the sound sent arrives after the listener’s own went on', () => {
    const first = arrives({ song: sound('warm', 2) });
    const settled = landed(first.state);
    // The sender looked its sound up a moment later: the song is asked about
    // again with it.
    const told = run(settled.state, [
      [3, { kind: 'reconsider' }],
      [
        4,
        {
          kind: 'matched',
          identity: mean,
          song: sound('warm', 2),
          linked: linked('song'),
        },
      ],
    ]);
    expect(applies(told.effects)).toEqual([]);
    expect(notices(told.effects)).toEqual([
      expect.objectContaining({
        owner: 'song',
        linked: expect.objectContaining({ from: 'SWEST-YOGA' }),
      }),
    ]);
    // And not again for the same sound.
    const again = run(told.state, [
      [
        5,
        {
          kind: 'matched',
          identity: mean,
          song: sound('warm', 2),
          linked: linked('song'),
        },
      ],
    ]);
    expect(notices(again.effects)).toEqual([]);
  });
});

describe('the sound sent is handed back like any song’s', () => {
  const playing = () => landed(arrives({ linked: linked() }).state).state;

  it('when the next song has none, at its answer and not before', () => {
    const moved = run(playing(), [
      [3, { kind: 'nowPlaying', identity: next, isPlaying: true }],
    ]);
    // Held for the next song's answer: a third sound between two is not put on.
    expect(applies(moved.effects)).toEqual([]);
    const answered = run(moved.state, [
      [4, { kind: 'matched', identity: next }],
    ]);
    expect(applies(answered.effects)).toEqual([
      { kind: 'apply', sound: own, isLent: false },
    ]);
  });

  it('when the song goes: the link paused, unlinked or dropped', () => {
    const gone = run(playing(), [
      [3, { kind: 'nowPlaying', identity: undefined, isPlaying: false }],
    ]);
    expect(applies(gone.effects)).toEqual([
      { kind: 'apply', sound: own, isLent: false },
    ]);
    expect(gone.state.session).toBeUndefined();
  });

  it('when its computer stops sending one in the middle of the song', () => {
    const withdrawn = run(playing(), [
      [3, { kind: 'reconsider' }],
      [4, { kind: 'matched', identity: mean }],
    ]);
    expect(applies(withdrawn.effects)).toEqual([
      { kind: 'apply', sound: own, isLent: false },
    ]);
    expect(withdrawn.state.session?.owner).toBeUndefined();
  });

  it('control: the same song asked about again with the same sound changes nothing', () => {
    const same = run(playing(), [
      [3, { kind: 'reconsider' }],
      [4, { kind: 'matched', identity: mean, linked: linked() }],
    ]);
    expect(applies(same.effects)).toEqual([]);
    expect(notices(same.effects)).toEqual([]);
  });

  it('and a new sound sent for the same song goes on in its place', () => {
    const changed = run(playing(), [
      [3, { kind: 'reconsider' }],
      [
        4,
        {
          kind: 'matched',
          identity: mean,
          linked: linked('album', 'k9', sound('user-chain:linked-k9', 5)),
        },
      ],
    ]);
    expect(applies(changed.effects)).toEqual([
      { kind: 'apply', sound: sound('user-chain:linked-k9', 5), isLent: true },
    ]);
  });

  it('is never filed: only Save for this song keeps it, as the song’s own', () => {
    const state = playing();
    expect(
      run(state, [
        [3, { kind: 'nowPlaying', identity: undefined, isPlaying: false }],
      ]).effects.some(({ kind }) => kind === 'save'),
    ).toBe(false);
    const saved = run(state, [[3, { kind: 'saveNow' }]]);
    expect(saved.effects).toContainEqual({
      kind: 'save',
      identity: mean,
      sound: theirs,
    });
    expect(saved.state.session?.owner).toBe('song');
  });
});
