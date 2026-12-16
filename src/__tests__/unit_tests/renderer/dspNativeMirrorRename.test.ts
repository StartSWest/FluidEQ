/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A tag write that renames the song playing leaves it playing.
 *
 * Main pauses the song, writes it, renames it and puts it back on the same
 * deck at the same second under its new name (`deckRelease.ts`); only then
 * is the window told. The player's file changes, and the mirror took every
 * change of file for a new song: a cut from the top, or a crossfade of the
 * song into itself. `renamedFrom` says it is the same song, and the mirror
 * only takes the new name.
 */
import { DSP_DEFAULTS } from '../../../common/dsp/chain';
import { INativeBackendController } from '../../../renderer/dsp/nativeBackend';
import createNativeMirror from '../../../renderer/dsp/nativeMirror';

/** A host that does what it is told and writes down what it was told. */
const recordingHost = () => {
  const calls: string[] = [];
  const ok =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push(`${name} ${args.map(String).join(' ')}`.trim());
      return Promise.resolve(true);
    };
  const controller = {
    engage: () => Promise.resolve(true),
    disengage: () => Promise.resolve(),
    update: () => Promise.resolve(true),
    transport: {
      load: ok('load'),
      loadFor: (purpose: string, path: string, seconds: number) => {
        calls.push(`loadFor ${purpose} ${path} ${seconds}`);
        return Promise.resolve(purpose === 'handoff' ? 0 : undefined);
      },
      unload: ok('unload'),
      play: ok('play'),
      pause: ok('pause'),
      seek: ok('seek'),
      select: ok('select'),
      setVolume: ok('setVolume'),
      crossfade: ok('crossfade'),
      setCrossfadeTable: ok('setCrossfadeTable'),
      setTrackGains: ok('setTrackGains'),
    },
  } as unknown as INativeBackendController;
  return { controller, calls };
};

// An element the mirror can listen to: it holds a started deck down while
// the host has the song.
const element = (): HTMLMediaElement =>
  Object.assign(new EventTarget(), {
    muted: false,
    paused: false,
    play: () => Promise.resolve(),
    pause: () => undefined,
  }) as unknown as HTMLMediaElement;

/** The files the mirror names as the host's clock, and a wait for one. */
const clockTold = () => {
  const told: (string | undefined)[] = [];
  const waiting = new Map<string | undefined, () => void>();
  return {
    told,
    onClockTrack: (path: string | undefined) => {
      told.push(path);
      waiting.get(path)?.();
    },
    named: (path: string) =>
      new Promise<void>((resolve) => {
        waiting.set(path, resolve);
      }),
  };
};

const transition = {
  durationMs: DSP_DEFAULTS.crossfade.durationMs,
  curve: DSP_DEFAULTS.crossfade.curve,
  shape: DSP_DEFAULTS.crossfade.shape,
};

/** One song playing on the host; `hostSeconds` is where the host says it
 * is, undefined for a deck with nothing on it. */
const playing = async (hostSeconds: number | undefined) => {
  const host = recordingHost();
  const clock = clockTold();
  const mirror = createNativeMirror(host.controller, [element()], undefined, {
    onClockTrack: clock.onClockTrack,
    readHostPosition: () => hostSeconds,
  });
  const first = clock.named('C:/Evanescence/01 - Sweet Sacrifice.mp3');
  mirror.sync({
    mediaPath: 'C:/Evanescence/01 - Sweet Sacrifice.mp3',
    isPlaying: true,
    positionMs: 0,
  });
  await first;
  host.calls.length = 0;
  return { host, clock, mirror };
};

const RENAMED = 'C:/Evanescence/01 Sweet Sacrifice.mp3';

describe('the song playing, renamed by a tag write', () => {
  it('goes on as it is: only the name changes, and the host is told nothing', async () => {
    const { host, clock, mirror } = await playing(83.5);

    const named = clock.named(RENAMED);
    mirror.sync({
      mediaPath: RENAMED,
      renamedFrom: 'C:/Evanescence/01 - Sweet Sacrifice.mp3',
      isPlaying: true,
      positionMs: 0,
      transition,
    });
    await named;

    expect(host.calls).toEqual([]);
    // The clock goes straight from the old name to the new: never a moment
    // in which the host's position is said to be nobody's.
    expect(clock.told).toEqual([
      'C:/Evanescence/01 - Sweet Sacrifice.mp3',
      RENAMED,
    ]);
  });

  it('control: the same change of file, not said to be a rename, is a new song faded in', async () => {
    const { host, clock, mirror } = await playing(83.5);

    const named = clock.named(RENAMED);
    mirror.sync({
      mediaPath: RENAMED,
      isPlaying: true,
      positionMs: 0,
      transition,
    });
    await named;

    expect(host.calls).toContain(`loadFor handoff ${RENAMED} 0`);
    expect(host.calls.some((call) => call.startsWith('crossfade'))).toBe(true);
  });

  it('is loaded like any song when the host has nothing on its deck', async () => {
    const { host, clock, mirror } = await playing(undefined);

    const named = clock.named(RENAMED);
    mirror.sync({
      mediaPath: RENAMED,
      renamedFrom: 'C:/Evanescence/01 - Sweet Sacrifice.mp3',
      isPlaying: true,
      positionMs: 0,
    });
    await named;

    expect(host.calls).toContain(`loadFor handoff ${RENAMED} 0`);
  });

  it('does not make the next change of song a rename', async () => {
    const { host, clock, mirror } = await playing(83.5);
    const renamed = clock.named(RENAMED);
    mirror.sync({
      mediaPath: RENAMED,
      renamedFrom: 'C:/Evanescence/01 - Sweet Sacrifice.mp3',
      isPlaying: true,
      positionMs: 0,
    });
    await renamed;

    // The player keeps saying where the song came from while it plays.
    const next = clock.named('C:/Evanescence/02 Call Me When Youre Sober.mp3');
    mirror.sync({
      mediaPath: 'C:/Evanescence/02 Call Me When Youre Sober.mp3',
      renamedFrom: 'C:/Evanescence/01 - Sweet Sacrifice.mp3',
      isPlaying: true,
      positionMs: 0,
    });
    await next;

    expect(host.calls).toContain(
      'loadFor handoff C:/Evanescence/02 Call Me When Youre Sober.mp3 0',
    );
  });
});
