/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import {
  DYNAMICS_DEFAULTS,
  type IDynamicsSettings,
} from '../../common/dsp/dynamicsStage';
import { readDspDynamicsReport } from './dynamicsTelemetry';
import {
  createDynamicsLive,
  stateOf,
  type IDynamicsBandLive,
  type TDynamicsState,
} from './dynamicsLive';
import { startGraphLoop } from './graphLoop';
import { createSteadyReading } from './steadyReading';
import { readDspAnalysisLive } from './store';

export interface IDynamicsFrame {
  bands: readonly IDynamicsBandLive[];
  /**
   * Whether the readouts are refreshed on this frame: the dots move every
   * frame, the numbers and their words four times a second, which is as fast
   * as one can be read.
   */
  labels: boolean;
  /**
   * What the readouts say: each band's gain as the mean of its last half
   * second and the word that goes with that figure. Said from every frame's
   * own gain, a band working around its threshold read "Lifting", "Holding"
   * and back within a blink (Ivan, 2026-12-23: "lifting holding is too fast
   * and glitching"). Sound that stops, or a stage switched off, is said at
   * once: neither follows the music.
   */
  said: readonly IDynamicsBandLive[];
}

type TListener = (frame: IDynamicsFrame) => void;

/** One frame's news, handed to whichever parts of the card draw it. */
export interface IDynamicsBus {
  subscribe: (listener: TListener) => () => void;
  /** The frame last handed out, for a part that mounts between frames. */
  last: () => IDynamicsFrame | undefined;
}

const RESTING_BANDS = createDynamicsLive().read(
  undefined,
  false,
  DYNAMICS_DEFAULTS,
  0,
);

const RESTING: IDynamicsFrame = {
  bands: RESTING_BANDS,
  labels: true,
  said: RESTING_BANDS,
};

const FOLLOWS_MUSIC: ReadonlySet<TDynamicsState> = new Set([
  'untouched',
  'lifting',
  'holding',
]);

/**
 * The readouts' own reading of the bands: a quarter second's mean, averaged
 * with the quarter before it, and the word for that figure.
 */
export const createDynamicsReadouts = () => {
  const quarters = RESTING_BANDS.map(() => createSteadyReading('mean'));
  const before: (number | undefined)[] = RESTING_BANDS.map(() => undefined);
  let said: readonly IDynamicsBandLive[] = RESTING_BANDS;
  return {
    /** What to say at this frame, and whether it differs from the last. */
    read(bands: readonly IDynamicsBandLive[], now: number) {
      let isNew = false;
      const next = bands.map((band, index) => {
        const last = said[index];
        if (!FOLLOWS_MUSIC.has(band.state) || !band.now) {
          quarters[index]?.reset();
          before[index] = undefined;
          if (last?.state === band.state && !last.now) {
            return last;
          }
          isNew = true;
          return { ...band, now: undefined };
        }
        const mean = quarters[index]?.sample(now, band.now.gainDb);
        if (mean === undefined && last && FOLLOWS_MUSIC.has(last.state)) {
          return last;
        }
        const quarter = mean ?? band.now.gainDb;
        const gainDb = (quarter + (before[index] ?? quarter)) / 2;
        before[index] = quarter;
        isNew = true;
        return {
          ...band,
          state: stateOf(gainDb),
          now: { ...band.now, gainDb },
        };
      });
      said = next;
      return { said, isNew };
    },
    reset() {
      quarters.forEach((quarter) => quarter.reset());
      before.fill(undefined);
    },
  };
};

/**
 * A bus that never moves: for a drawing of the controls on example
 * settings (Help's figure), where the engine's live readings belong to the
 * user's own settings and would ride a curve that is not theirs.
 */
export const RESTING_DYNAMICS: IDynamicsBus = {
  subscribe: () => () => undefined,
  last: () => RESTING,
};

const createBus = () => {
  const listeners = new Set<TListener>();
  let latest: IDynamicsFrame | undefined;
  const bus: IDynamicsBus = {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    last: () => latest,
  };
  const publish = (frame: IDynamicsFrame) => {
    latest = frame;
    listeners.forEach((listener) => listener(frame));
  };
  return { bus, publish };
};

/**
 * The stage's live readings for the card's curves and readouts, read once
 * per frame from the window's one meter store and handed out without a
 * React render: a render per audio block across three curves is the cost
 * the DSP page's graphs were built to avoid.
 */
const useDynamicsLive = (settings: IDynamicsSettings): IDynamicsBus => {
  const current = useRef(settings);
  current.current = settings;
  const redraw = useRef<(() => void) | undefined>(undefined);
  // The first frame is read as the card renders, so the readouts and the
  // hint are what the music says from the first paint rather than a frame
  // of "no sound" that the loop corrects a frame later.
  const [{ bus, publish, live, readouts }] = useState(() => {
    const made = {
      ...createBus(),
      live: createDynamicsLive(),
      readouts: createDynamicsReadouts(),
    };
    const isLive = readDspAnalysisLive();
    const now = performance.now();
    const bands = made.live.read(
      isLive ? readDspDynamicsReport() : undefined,
      isLive,
      settings,
      now,
    );
    made.publish({
      bands,
      labels: true,
      said: made.readouts.read(bands, now).said,
    });
    return made;
  });

  useEffect(() => {
    const loop = startGraphLoop(
      () => {
        const now = performance.now();
        const isLive = readDspAnalysisLive();
        const bands = live.read(
          isLive ? readDspDynamicsReport() : undefined,
          isLive,
          current.current,
          now,
        );
        const { said, isNew } = readouts.read(bands, now);
        publish({ bands, labels: isNew, said });
      },
      {
        onEngineGone: () => {
          live.reset();
          readouts.reset();
        },
      },
    );
    redraw.current = loop.schedule;
    return () => {
      redraw.current = undefined;
      loop.stop();
    };
  }, [live, publish, readouts]);

  // A settings change moves the curve under a dot that may be standing
  // still: one frame redraws it there, playing or not.
  useEffect(() => {
    redraw.current?.();
  }, [settings]);

  return bus;
};

export default useDynamicsLive;
