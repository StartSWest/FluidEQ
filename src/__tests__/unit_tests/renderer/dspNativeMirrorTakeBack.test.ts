/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A song the host takes back after one it refused is heard once.
 *
 * A file the host cannot read hands the sound to the player's own media
 * elements, unmuted (`giveUpTrack`). The next song the host CAN read goes
 * back to the host, and the elements were only paused there, never muted
 * again: an element still running, or started by the player's loader after
 * the host had already taken the song, played out loud on top of the host.
 * Ivan, 2026-12-15, after a corrupt mp3 in the queue: "the lib, when next
 * something plays, 2 times the sound at the time".
 */
import { DSP_DEFAULTS } from '../../../common/dsp/chain';
import { INativeBackendController } from '../../../renderer/dsp/nativeBackend';
import createNativeMirror from '../../../renderer/dsp/nativeMirror';

const UNREADABLE = 'C:/music/corrupt.mp3';

/** A host that opens every file but the unreadable ones. */
const host = (): INativeBackendController => {
  const ok = () => Promise.resolve(true);
  return {
    engage: () => Promise.resolve(true),
    disengage: () => Promise.resolve(),
    update: () => Promise.resolve(true),
    transport: {
      load: ok,
      loadFor: (purpose: string, path: string) =>
        Promise.resolve(
          purpose === 'handoff' && !path.startsWith(UNREADABLE) ? 0 : undefined,
        ),
      unload: ok,
      play: ok,
      pause: ok,
      seek: ok,
      select: ok,
      setVolume: ok,
      crossfade: ok,
      setCrossfadeTable: ok,
      setTrackGains: ok,
    },
  } as unknown as INativeBackendController;
};

/** Enough of an element to be muted, paused and started. */
const fakeElement = (): HTMLMediaElement => {
  const element = {
    muted: false,
    paused: true,
    play: () => {
      element.paused = false;
      return Promise.resolve();
    },
    pause: () => {
      element.paused = true;
    },
  };
  return element as unknown as HTMLMediaElement;
};

/**
 * Waits on what the mirror says, never on a clock: the song named as the
 * host's (the step that took it is over, stand-down included) and a refusal
 * (the hand-back is done).
 */
const watched = () => {
  let onNamed: ((path: string | undefined) => void) | undefined;
  let onRefused: (() => void) | undefined;
  return {
    options: {
      onClockTrack: (path: string | undefined) => onNamed?.(path),
      onTrackRefused: () => onRefused?.(),
    },
    named: (path: string) =>
      new Promise<void>((resolve) => {
        onNamed = (told) => {
          if (told === path) {
            resolve();
          }
        };
      }),
    refused: () =>
      new Promise<void>((resolve) => {
        onRefused = resolve;
      }),
  };
};

const transition = {
  durationMs: DSP_DEFAULTS.crossfade.durationMs,
  curve: DSP_DEFAULTS.crossfade.curve,
  shape: DSP_DEFAULTS.crossfade.shape,
};

describe.each([
  ['crossfading', transition],
  ['cutting', undefined],
])('the native mirror, %s from a refused song', (_name, fade) => {
  const play = (
    mirror: ReturnType<typeof createNativeMirror>,
    mediaPath: string,
  ) =>
    mirror.sync({
      mediaPath,
      isPlaying: true,
      positionMs: 0,
      transition: fade,
    });

  it('keeps every element silent once the host takes the next song', async () => {
    const watch = watched();
    const elements = [fakeElement(), fakeElement()];
    const mirror = createNativeMirror(
      host(),
      elements,
      undefined,
      watch.options,
    );

    let named = watch.named('C:/music/one.mp3');
    play(mirror, 'C:/music/one.mp3');
    await named;
    // The loader started the deck a moment after the host had the song.
    await elements[0].play();

    const refused = watch.refused();
    play(mirror, UNREADABLE);
    await refused;
    // Positive control: the refusal does hand the sound to the elements.
    expect(elements.map((element) => element.muted)).toEqual([false, false]);

    named = watch.named('C:/music/three.mp3');
    play(mirror, 'C:/music/three.mp3');
    await named;
    // And the loader starts this one's deck after the host took it too.
    await elements[1].play();

    expect(elements.map((element) => element.muted)).toEqual([true, true]);
  });

  it('hands the sound back again when the next song is refused too', async () => {
    // The take-back's mute is the mirror's and the next hand-back undoes it:
    // a second unreadable song is heard from the elements, not silence.
    const watch = watched();
    const elements = [fakeElement(), fakeElement()];
    const mirror = createNativeMirror(
      host(),
      elements,
      undefined,
      watch.options,
    );

    let refused = watch.refused();
    play(mirror, UNREADABLE);
    await refused;
    const named = watch.named('C:/music/two.mp3');
    play(mirror, 'C:/music/two.mp3');
    await named;
    refused = watch.refused();
    play(mirror, `${UNREADABLE}.again`);
    await refused;

    expect(elements.map((element) => element.muted)).toEqual([false, false]);
  });
});
