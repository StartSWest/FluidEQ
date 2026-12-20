/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every end of every song moves the list on, however often the song has
 * ended before (Ivan, 2026-12-10: "sometimes the song ends and doesn't
 * repeat or jump to the next one"). The mark that keeps one end from being
 * acted on twice outlived the end: a song gone back to was still marked,
 * and the next time it ended nothing happened.
 */
import { renderHook } from '@testing-library/react';
import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import { currentTrackId, type ILibraryQueue } from 'common/library/queue';
import useTrackEnd from 'renderer/library/player/useTrackEnd';

type TOptions = Parameters<typeof useTrackEnd>[0];

interface IMoment {
  hostEnded: boolean;
  /** The song the host's clock is about; the playing one unless told. */
  clock?: string | undefined;
  positionMs?: number;
}

const setUp = (
  start: Partial<ILibraryQueue>,
  dspSettings: IDspSettings = DSP_DEFAULTS,
) => {
  const element = { currentTime: 0 } as unknown as HTMLAudioElement;
  const held: { queue: ILibraryQueue } = {
    queue: {
      trackIds: ['a', 'b', 'c'],
      order: [0, 1, 2],
      position: 0,
      repeat: 'off',
      isShuffled: false,
      ...start,
    },
  };
  const seekHost = jest.fn();
  const endedTrackRef: TOptions['endedTrackRef'] = { current: undefined };
  const naturalCrossfadeTrackRef: TOptions['naturalCrossfadeTrackRef'] = {
    current: undefined,
  };
  const playing = () => currentTrackId(held.queue);
  const options = (moment: IMoment): TOptions => ({
    queueRef: { current: held.queue },
    setQueue: (next) => {
      const queue = typeof next === 'function' ? next(held.queue) : next;
      if (queue) {
        held.queue = queue;
      }
    },
    setIsPlaying: jest.fn(),
    setRetainWhenHidden: jest.fn(),
    trackIdRef: { current: playing() },
    audioElementRef: { current: element },
    endedTrackRef,
    naturalCrossfadeTrackRef,
    programmeEdgesRef: { current: new Map() },
    hostOwnsTransportRef: { current: true },
    seekHost,
    hostEnded: moment.hostEnded,
    hostClockTrackId: 'clock' in moment ? moment.clock : playing(),
    elementTrackRef: { current: new Map() },
    dspSettings,
    publishedPositionMs: moment.positionMs ?? 0,
    publishedDurationMs: 180_000,
  });
  const { rerender } = renderHook(
    (moment: IMoment) => useTrackEnd(options(moment)),
    { initialProps: { hostEnded: false } as IMoment },
  );
  return {
    playing,
    seekHost,
    now: rerender,
    /** The song ends, and the host takes whatever the list moved on to. */
    end: () => {
      rerender({ hostEnded: true });
      // The old song's last frame, until the host has the new one.
      rerender({ hostEnded: true, clock: undefined });
      rerender({ hostEnded: false });
    },
    repeat: (repeat: ILibraryQueue['repeat']) => {
      held.queue = { ...held.queue, repeat };
    },
    goTo: (position: number) => {
      held.queue = { ...held.queue, position };
      rerender({ hostEnded: false, clock: undefined });
      rerender({ hostEnded: false });
    },
  };
};

const crossfading: IDspSettings = {
  ...DSP_DEFAULTS,
  enabled: true,
  crossfade: { ...DSP_DEFAULTS.crossfade, enabled: true },
};

it('moves on at the end of a song gone back to', () => {
  const list = setUp({});
  list.end();
  expect(list.playing()).toBe('b');
  list.goTo(0);
  list.end();
  expect(list.playing()).toBe('b');
});

it('repeats on Repeat One a song that had ended before', () => {
  const list = setUp({ repeat: 'all' });
  list.end();
  list.goTo(0);
  list.repeat('one');
  list.end();
  expect(list.playing()).toBe('a');
  expect(list.seekHost).toHaveBeenCalledWith(0);
});

it('moves on once for one end, however long the host holds it', () => {
  const list = setUp({});
  list.now({ hostEnded: true });
  list.now({ hostEnded: true, clock: undefined });
  list.now({ hostEnded: true, clock: undefined });
  expect(list.playing()).toBe('b');
});

it('goes round a list on Repeat All, and round again', () => {
  const list = setUp({ repeat: 'all' });
  const heard = Array.from({ length: 7 }, () => {
    list.end();
    return list.playing();
  });
  expect(heard).toEqual(['b', 'c', 'a', 'b', 'c', 'a', 'b']);
});

it('starts the only song of a list on Repeat All again, every time', () => {
  const list = setUp({ trackIds: ['a'], order: [0], repeat: 'all' });
  list.end();
  expect(list.seekHost).toHaveBeenLastCalledWith(0);
  list.end();
  expect(list.seekHost).toHaveBeenCalledTimes(2);
});

it('plays a song listed twice running twice', () => {
  const list = setUp({ trackIds: ['a', 'a', 'b'] });
  list.end();
  expect(list.seekHost).toHaveBeenCalledTimes(1);
  expect(list.playing()).toBe('a');
  list.end();
  expect(list.playing()).toBe('b');
});

it('leaves the last song stopped at its end with repeat off', () => {
  const list = setUp({ position: 2 });
  list.end();
  expect(list.playing()).toBe('c');
  expect(list.seekHost).not.toHaveBeenCalled();
});

it('hears an end that came before the host was known to have the song', () => {
  const list = setUp({});
  list.now({ hostEnded: true, clock: undefined });
  expect(list.playing()).toBe('a');
  list.now({ hostEnded: true });
  expect(list.playing()).toBe('b');
});

it('never crosses a song into itself, and still repeats it', () => {
  const list = setUp(
    { trackIds: ['a'], order: [0], repeat: 'all' },
    crossfading,
  );
  list.now({ hostEnded: false, positionMs: 179_500 });
  list.end();
  expect(list.seekHost).toHaveBeenCalledWith(0);
});
