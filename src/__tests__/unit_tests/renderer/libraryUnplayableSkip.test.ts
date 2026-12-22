/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song whose file will not open is passed over, and the list stops only
 * where moving on cannot help (`unplayableSkip.ts`).
 */
import { ILibraryQueue } from '../../../common/library/queue';
import { decideUnplayableSkip } from '../../../renderer/library/player/unplayableSkip';

const queueOf = (
  trackIds: string[],
  position: number,
  repeat: ILibraryQueue['repeat'] = 'off',
): ILibraryQueue => ({
  trackIds,
  order: trackIds.map((_, index) => index),
  position,
  repeat,
  isShuffled: false,
});

const nobody = new Set<string>();

it('stays where it is when the folder the song is in has gone', () => {
  const queue = queueOf(['a', 'b', 'c'], 0);
  expect(decideUnplayableSkip(queue, 'a', nobody).kind).toBe('next');
  expect(decideUnplayableSkip(queue, 'a', nobody, true).kind).toBe('stop');
});

describe('passing over a song that will not open', () => {
  it('moves on to the next song', () => {
    const decision = decideUnplayableSkip(
      queueOf(['a', 'broken', 'c'], 1),
      'broken',
      nobody,
    );
    expect(decision).toEqual({
      kind: 'next',
      queue: queueOf(['a', 'broken', 'c'], 2),
      nextTrackId: 'c',
    });
  });

  it('wraps round on repeat all, as the end of a song would', () => {
    const decision = decideUnplayableSkip(
      queueOf(['a', 'broken'], 1, 'all'),
      'broken',
      nobody,
    );
    expect(decision).toMatchObject({ kind: 'next', nextTrackId: 'a' });
  });

  it('moves on from repeat one, and stops with it at the end of the list', () => {
    const decision = decideUnplayableSkip(
      queueOf(['broken', 'b'], 0, 'one'),
      'broken',
      nobody,
    );
    expect(decision).toEqual({
      kind: 'next',
      queue: queueOf(['broken', 'b'], 1, 'one'),
      nextTrackId: 'b',
    });
    expect(
      decideUnplayableSkip(
        queueOf(['a', 'broken'], 1, 'one'),
        'broken',
        nobody,
      ),
    ).toEqual({ kind: 'stop' });
  });

  it('stops at the end of the list with repeat off', () => {
    expect(
      decideUnplayableSkip(queueOf(['a', 'broken'], 1), 'broken', nobody),
    ).toEqual({ kind: 'stop' });
  });

  it('stops on a list of one, even on repeat all', () => {
    expect(
      decideUnplayableSkip(queueOf(['broken'], 0, 'all'), 'broken', nobody),
    ).toEqual({ kind: 'stop' });
  });

  it('stops before going round a list of broken files again', () => {
    expect(
      decideUnplayableSkip(
        queueOf(['x', 'broken'], 1, 'all'),
        'broken',
        new Set(['x']),
      ),
    ).toEqual({ kind: 'stop' });
  });

  it('does nothing for a song that is no longer the one wanted', () => {
    expect(
      decideUnplayableSkip(queueOf(['a', 'broken', 'c'], 2), 'broken', nobody),
    ).toEqual({ kind: 'ignore' });
  });
});
