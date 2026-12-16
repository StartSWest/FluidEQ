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

/**
 * Enough of an element to be muted, paused and started, and to say it
 * started: a real one fires `play` as it does.
 */
const fakeElement = (): HTMLMediaElement => {
  const element = Object.assign(new EventTarget(), {
    muted: false,
    paused: true,
    play: () => {
      element.paused = false;
      element.dispatchEvent(new Event('play'));
      return Promise.resolve();
    },
    pause: () => {
      element.paused = true;
    },
  });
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

/**
 * And not decoding: an element the player starts after the host has the song
 * is stood down as it starts, then given back like the others.
 */
describe('the native mirror, while the host holds the song', () => {
  const play = (
    mirror: ReturnType<typeof createNativeMirror>,
    mediaPath: string,
  ) => mirror.sync({ mediaPath, isPlaying: true, positionMs: 0 });

  it('stands down an element started after it took the song', async () => {
    const watch = watched();
    const element = fakeElement();
    const mirror = createNativeMirror(
      host(),
      [element],
      undefined,
      watch.options,
    );
    const named = watch.named('C:/music/one.mp3');
    play(mirror, 'C:/music/one.mp3');
    await named;

    await element.play();

    expect(element.paused).toBe(true);
  });

  it('lets the elements play again once it hands the sound back', async () => {
    const watch = watched();
    const element = fakeElement();
    const mirror = createNativeMirror(
      host(),
      [element],
      undefined,
      watch.options,
    );
    const named = watch.named('C:/music/one.mp3');
    play(mirror, 'C:/music/one.mp3');
    await named;
    // Started late and stood down: the hand-back resumes it with the rest.
    await element.play();
    const refused = watch.refused();
    play(mirror, UNREADABLE);
    await refused;
    expect(element.paused).toBe(false);

    // Positive control on the hold itself: let go, a start is a start.
    element.pause();
    await element.play();
    expect(element.paused).toBe(false);
  });
});
