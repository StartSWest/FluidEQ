/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  borrowed,
  kinds,
  later,
  nextRemembered,
  original,
  playing,
  remembered,
  run,
  songA,
  songB,
  sound,
} from '../../utils/songSoundFixtures';

/**
 * A switch of output while a song or an album plays its own sound: the sound
 * goes on on the output reached (Ivan, 2026-12-11: "when switching outputs is
 * not restoring the current playing album or song preset"), and each output
 * gets its listener's own back.
 */
describe('Auto EQ song sounds: a switch of output', () => {
  it('releases a loan on a change of output, and lends nothing over a sound not read yet', () => {
    const changed = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [2 * later + 4, { kind: 'tick' }],
      [2 * later + 5, { kind: 'soundChanged', sound: nextRemembered }],
      [2 * later + 6, { kind: 'closing' }],
    ]);
    expect(changed.effects).toEqual([{ kind: 'release' }]);
    expect(changed.state.deviceId).toBe('second');
  });

  it('takes a loan left on another output up again when the same song still plays there', () => {
    const back = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [later + 4, { kind: 'deviceChanged', deviceId: 'main' }],
    ]);
    expect(back.effects).toEqual([{ kind: 'release' }, { kind: 'release' }]);
    expect(back.state.session?.owner).toBe('song');
    expect(back.state.session?.isLoaded).toBe(false);
    // Its end hands the listener's own back on that output.
    const ended = run(back.state, [[later + 5, { kind: 'closing' }]]);
    expect(ended.effects).toEqual([
      { kind: 'apply', sound: original, isLent: false },
    ]);
    // The control: on the other output nothing is lent, nothing handed back.
    const there = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [later + 4, { kind: 'closing' }],
    ]);
    expect(there.effects).toEqual([{ kind: 'release' }]);
  });

  it('hands a loan left on another output back on the way in once its song is over', () => {
    const back = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [later + 4, { kind: 'nowPlaying', identity: songB, isPlaying: true }],
      [later + 5, { kind: 'deviceChanged', deviceId: 'main' }],
    ]);
    // Another song plays: its answer decides, as between two songs.
    expect(kinds(back.effects, 'return')).toEqual([]);
    expect(back.state.owed).toEqual({ sound: original });
    expect(back.state.parked?.main).toBeUndefined();
    const answered = run(back.state, [
      [later + 6, { kind: 'outputLanded', deviceId: 'main', isPlayback: true }],
      [later + 7, { kind: 'matched', identity: songB }],
    ]);
    expect(answered.effects).toEqual([
      { kind: 'lookup', identity: songB },
      { kind: 'apply', sound: original, isLent: false },
    ]);
    // Opened only to be edited, it gets the listener's own at once.
    const onlyEdited = run(back.state, [
      [
        later + 6,
        { kind: 'outputLanded', deviceId: 'main', isPlayback: false },
      ],
    ]);
    expect(onlyEdited.effects).toEqual([
      { kind: 'apply', sound: original, isLent: false },
    ]);
    // Nothing playing is nothing to wait for.
    const silent = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [later + 4, { kind: 'nowPlaying', isPlaying: false }],
      [later + 5, { kind: 'deviceChanged', deviceId: 'main' }],
    ]);
    expect(silent.effects).toContainEqual({ kind: 'return' });
    // An output left with nothing lent brings nothing back.
    const plain = run(playing().state, [
      [later + 1, { kind: 'matched', identity: songA }],
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      [later + 4, { kind: 'nowPlaying', identity: songB, isPlaying: true }],
      [later + 5, { kind: 'deviceChanged', deviceId: 'main' }],
    ]);
    expect(kinds(plain.effects, 'return')).toEqual([]);
  });

  describe('a switch of output while a song with a sound plays', () => {
    const second = sound('rock', 3);
    const switched = run(borrowed().state, [
      [later + 3, { kind: 'deviceChanged', deviceId: 'second' }],
      // The window reads the output in two renders: until its own id lands,
      // what it hears is still the one left.
      [later + 4, { kind: 'soundChanged', sound: remembered }],
    ]);

    it('asks nothing until the output reached is read', () => {
      expect(kinds(switched.effects, 'lookup')).toEqual([]);
      const early = run(switched.state, [
        [later + 5, { kind: 'reconsider' }],
        [
          later + 6,
          { kind: 'outputLanded', deviceId: 'main', isPlayback: true },
        ],
      ]);
      expect(early.effects).toEqual([]);
    });

    it('puts the song’s sound on there, over that output’s own', () => {
      const lent = run(switched.state, [
        [later + 5, { kind: 'soundChanged', sound: second }],
        [
          later + 5,
          { kind: 'outputLanded', deviceId: 'second', isPlayback: true },
        ],
        [later + 6, { kind: 'matched', identity: songA, song: remembered }],
      ]);
      expect(lent.effects.slice(0, 2)).toEqual([
        { kind: 'lookup', identity: songA },
        { kind: 'apply', sound: remembered, isLent: true },
      ]);
      // And that output's own back at the song's end.
      const ended = run(lent.state, [[later + 7, { kind: 'closing' }]]);
      expect(ended.effects).toEqual([
        { kind: 'apply', sound: second, isLent: false },
      ]);
    });

    it('puts it on once, however often the output is read', () => {
      const landed = {
        kind: 'outputLanded',
        deviceId: 'second',
        isPlayback: true,
      } as const;
      const twice = run(switched.state, [
        [later + 5, landed],
        [later + 6, landed],
      ]);
      expect(kinds(twice.effects, 'lookup')).toHaveLength(1);
    });

    it('leaves an output opened only to be edited alone, until it plays', () => {
      const editing = run(switched.state, [
        [
          later + 5,
          { kind: 'outputLanded', deviceId: 'second', isPlayback: false },
        ],
      ]);
      expect(editing.effects).toEqual([]);
      const heard = run(editing.state, [
        [
          later + 6,
          { kind: 'outputLanded', deviceId: 'second', isPlayback: true },
        ],
      ]);
      expect(heard.effects).toEqual([{ kind: 'lookup', identity: songA }]);
    });
  });
});
