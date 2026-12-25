import { useEffect, useSyncExternalStore } from 'react';
import { IEnginePreamp } from '../../common/enginePreamp';
import type { IAudioDevice } from '../../common/constants';
import { lastReadAudioDevices, readKnownAudioDevices } from './equalizerApi';
import { readOutputEditor } from './outputEditor';
import { reportError } from './logger';
import { displayTickMs, isFrameDue, WINDOW_DRAWING_PACE_MS } from './framePace';
import { outputHearing } from '../audio/outputSignal';

/**
 * How far the engine's automatic preamp has to move before the window hears.
 *
 * Its protection trims the gain continuously, and between the ramps it takes
 * on loud passages the value dithers a step either side of where it sits —
 * -0.18, -0.20, -0.19 dB, several times a second, measured in the running
 * window. A twentieth of a decibel is 2.5 times that dither, under a pixel of
 * curve on the tallest graph, and inside the last digit the preamp field
 * shows, so nothing on screen is less true for skipping it. Switching on or
 * off, and starting or stopping, still arrive at once.
 */
const GAIN_STEP_DB = 0.05;

let snapshot: IEnginePreamp | undefined;
const listeners = new Set<() => void>();
const publish = (next?: IEnginePreamp) => {
  if (
    snapshot?.enabled === next?.enabled &&
    snapshot?.active === next?.active &&
    (snapshot === undefined ||
      next === undefined ||
      Math.abs(next.gainDb - snapshot.gainDb) < GAIN_STEP_DB)
  ) {
    return;
  }
  snapshot = next
    ? { ...next, gainDb: Math.round(next.gainDb * 100) / 100 }
    : undefined;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useEnginePreamp = () =>
  useSyncExternalStore(subscribe, () => snapshot);

/**
 * The automatic preamp as a live source, for drawing that follows it without
 * going through React.
 *
 * On loud passages the engine ramps the gain at display rate — -0.99 to -3.19
 * and back to -1.0 dB within 600 ms, a new value every 10 to 30 ms — and the
 * graph used to take it as state: each value rebuilt every curve and
 * re-rendered the chart, the axes and the look picker, 25 ms of main thread
 * apiece, 57 renders in five seconds of music. That was the graph stuttering.
 * Only the output curve depends on it, and only as a constant vertical offset,
 * so the chart moves that one curve itself (`Chart.tsx`).
 */
export const liveEnginePreamp = {
  /** Decibels applied to the output right now: zero while protection is off. */
  read: (): number => (snapshot?.enabled ? snapshot.gainDb : 0),
  subscribe,
};

/**
 * Whether the automatic preamp is doing anything, which is all the graph's
 * React tree needs: it decides whether the output curve is drawn at all, and
 * flips a few times a session rather than at display rate.
 */
export const useEnginePreampAudible = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => Math.abs(liveEnginePreamp.read()) > 0.01,
  );

/**
 * How long the engine's answer has been the same to its last digit, with
 * nothing sounding, before the reader rests. A ramp still ending, however
 * slowly, is a new answer every time.
 */
const STILL_MS = 1500;

/** How a hand on the window begins, whatever it goes on to change. */
const HAND = ['pointermove', 'pointerdown', 'wheel', 'keydown'] as const;

type TReadEnginePreamp = (
  endpoint: string,
) => Promise<IEnginePreamp | undefined>;

interface IReader {
  /** Reads again, if it was resting. */
  wake: () => void;
  stop: () => void;
}

/**
 * One engine read per frame while the window is on screen, at the window's
 * drawing pace (`WINDOW_DRAWING_PACE_MS`), following the output being
 * listened to. Returns how to stop it.
 *
 * Each read is a round trip to main. At every frame a 240 Hz display offers
 * that was 240 a second for a value only the graph's output curve draws,
 * which is itself drawn at that pace.
 *
 * And it rests in silence. The engine moves its gain by the sound it is
 * given, so with none, and nobody changing anything, it is one number: asked
 * for at every frame, it kept the window, main and the engine awake for as
 * long as the window was open with nothing playing. Sound, a hand on the
 * window and any change of the equaliser's state (`wake`) set it going
 * again. Where the capture cannot say whether anything sounds, it never
 * rests: the capture hears the default output alone, and the one being edited
 * can be another, with music on it.
 */
const startReader = (read: TReadEnginePreamp): IReader => {
  let disposed = false;
  let generation = 0;
  let animation = 0;
  let endpoint: string | undefined;
  /** Whether `endpoint` is the output the capture hears. */
  let isHeardOutput = false;
  // Said once per run of failures, not once a frame.
  let failing = false;
  let lastReadAt: number | undefined;
  let lastTickAt: number | undefined;
  let tickMs = 1000 / 60;
  let isResting = false;
  let answer = '';
  let answeredSince: number | undefined;
  const isStill = (next: IEnginePreamp | undefined, now: number): boolean => {
    const said = `${next?.enabled} ${next?.active} ${next?.gainDb}`;
    if (said !== answer || answeredSince === undefined) {
      answer = said;
      answeredSince = now;
    }
    return (
      isHeardOutput &&
      outputHearing.read() === false &&
      now - answeredSince >= STILL_MS
    );
  };
  const paint = async (now: number) => {
    const current = generation;
    if (disposed || document.hidden || !endpoint) {
      return;
    }
    tickMs = displayTickMs(now, lastTickAt, tickMs);
    lastTickAt = now;
    if (
      lastReadAt !== undefined &&
      !isFrameDue(now - lastReadAt, WINDOW_DRAWING_PACE_MS, tickMs)
    ) {
      animation = requestAnimationFrame(paint);
      return;
    }
    lastReadAt = now;
    let next: IEnginePreamp | undefined;
    try {
      next = await read(endpoint);
      if (disposed || current !== generation) {
        return;
      }
      failing = false;
      publish(next);
    } catch (error) {
      if (disposed || current !== generation) {
        return;
      }
      if (!failing) {
        reportError('reading final output preamp', error);
      }
      failing = true;
      publish();
    }
    // After a failure too: one read that failed used to end the loop, and the
    // live preamp stayed blank until the output changed or the window was
    // hidden and shown again.
    if (isStill(next, now)) {
      isResting = true;
      return;
    }
    animation = requestAnimationFrame(paint);
  };
  const wake = () => {
    // Counted again from here even when it was not resting: what the hand
    // changes reaches the engine a moment after it.
    answeredSince = undefined;
    if (isResting) {
      isResting = false;
      animation = requestAnimationFrame(paint);
    }
  };
  const letGo = () => {
    isResting = false;
    generation += 1;
    endpoint = undefined;
    cancelAnimationFrame(animation);
    publish();
  };
  const follow = (devices: readonly IAudioDevice[] | undefined) => {
    const heard = devices?.find((device) => device.isDefault)?.guid;
    const output = readOutputEditor().editor?.device.guid ?? heard;
    isHeardOutput = output === heard;
    if (output === endpoint) {
      return;
    }
    if (endpoint) {
      letGo();
    }
    endpoint = output;
    if (endpoint) {
      animation = requestAnimationFrame(paint);
    }
  };
  const confirm = async () => {
    const current = generation;
    try {
      const devices = await readKnownAudioDevices();
      if (!disposed && current === generation) {
        follow(devices);
      }
    } catch (error) {
      reportError('finding final output preamp', error);
    }
  };
  const start = () => {
    letGo();
    if (!disposed && !document.hidden) {
      confirm();
    }
  };
  // A window come back to goes on with the output it was reading, and has it
  // confirmed meanwhile: listing the outputs takes most of a second.
  const showOrHide = () => {
    letGo();
    if (!disposed && !document.hidden) {
      follow(lastReadAudioDevices());
      confirm();
    }
  };
  start();
  const stopHearing = outputHearing.subscribe(wake);
  HAND.forEach((name) =>
    window.addEventListener(name, wake, { capture: true, passive: true }),
  );
  window.addEventListener('fluideq-output-changed', start);
  window.addEventListener('fluideq-editor-changed', start);
  document.addEventListener('visibilitychange', showOrHide);
  return {
    wake,
    stop: () => {
      disposed = true;
      generation += 1;
      isResting = false;
      stopHearing();
      HAND.forEach((name) => window.removeEventListener(name, wake, true));
      cancelAnimationFrame(animation);
      publish();
      window.removeEventListener('fluideq-output-changed', start);
      window.removeEventListener('fluideq-editor-changed', start);
      document.removeEventListener('visibilitychange', showOrHide);
    },
  };
};

let holders = 0;
let reader: IReader | undefined;

/**
 * Keep the live preamp read while `enabled`, one reader for every caller.
 *
 * The side bar's dial and the amp's band screen each ran a loop of their
 * own, an engine read per frame apiece — and the side bar stays mounted,
 * only hidden, while the window is the amp, so the compact player asked the
 * engine twice a frame for one number. The first caller now starts the one
 * loop and the last to leave stops it; a caller that is not reading clears
 * the value only when nobody else is.
 *
 * `state` is what the engine's gain can follow besides the sound - the
 * equaliser's state - and a new one wakes a reader resting in silence: a
 * preset put on from the tray moves the gain with no hand on the window.
 */
export const useEnginePreampReader = (enabled: boolean, state: unknown) => {
  useEffect(() => {
    const read = window.electron?.ipcRenderer?.readEnginePreamp;
    if (!enabled || !read) {
      if (holders === 0) {
        publish();
      }
      return undefined;
    }
    holders += 1;
    if (holders === 1) {
      reader = startReader(read);
    }
    return () => {
      holders -= 1;
      if (holders === 0) {
        reader?.stop();
        reader = undefined;
      }
    };
  }, [enabled]);
  useEffect(() => {
    reader?.wake();
  }, [state]);
};
