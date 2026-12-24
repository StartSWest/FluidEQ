/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  readDspFootstepsReport,
  readDspGameReport,
} from '../../dsp/footstepsTelemetry';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Game filter's readings for a device: the last eight seconds of the game
 * in columns, as the page's own picture has them (`DspFootstepsGraph.tsx`),
 * how far each band is being lifted, how sure the engine is of a voice and how
 * much of the sound is environment.
 *
 * Steady (Ivan, 2026-12-23: "all needs to be smooth no super fast or
 * glitchy"): the columns glide by the phase of the one being filled, a light
 * rises over a few frames and sinks over a third of a second, and what is
 * printed stands for a quarter of a second.
 */

/** One column per analysis window (`FEQ_METER_WINDOW`, ~42.7 ms at 48 kHz). */
const COLUMN_MS = 43;
/** Eight seconds of them, and the one being filled. */
const COLUMNS = 188;
/** Half the way up to a new lift, a voice or a bed. */
const RISE_HALF_MS = 30;
/** Half the way down: the page's own lamps let go in 300 to 350 ms. */
const FALL_HALF_MS = 220;
/** The graph's figures ease back over 450 ms before they are printed. */
const SAID_HALF_MS = 310;
/** A page that was out of sight is not eased through all the time it missed. */
const LONGEST_FRAME_MS = 100;
/** Nothing, for a light. */
const AT_REST = 0.01;

const towards = (
  from: number,
  to: number,
  halfMs: number,
  elapsedMs: number,
): number => from + (to - from) * (1 - 2 ** (-elapsedMs / halfMs));

/** A light, or a band's lift: up at once with the sound, down slowly. */
const createLight = () => {
  let shown = 0;
  return (value: number, elapsedMs: number): number => {
    shown = towards(
      shown,
      value,
      value > shown ? RISE_HALF_MS : FALL_HALF_MS,
      elapsedMs,
    );
    if (shown < AT_REST && value < AT_REST) {
      shown = 0;
    }
    return shown;
  };
};

/**
 * A figure in decibels, either way from nothing: it holds the farthest it went
 * and eases back, and is printed four times a second.
 */
const createFigure = () => {
  const steady = createSteadyReading('farthest');
  let held = 0;
  let said = NaN;
  return {
    step: (now: number, value: number, elapsedMs: number): number => {
      held =
        Math.abs(value) > Math.abs(held)
          ? value
          : towards(held, value, SAID_HALF_MS, elapsedMs);
      said = steady.sample(now, held) ?? said;
      return said;
    },
    clear: () => {
      steady.reset();
      held = 0;
      said = NaN;
    },
  };
};

type TColumn = 'level' | 'cue' | 'bed' | 'lift' | 'calm';
const COLUMN_NAMES: readonly TColumn[] = [
  'level',
  'cue',
  'bed',
  'lift',
  'calm',
];
/** A column nobody measured: no level at all, never silence; and no lift. */
const EMPTY: Readonly<Record<TColumn, number>> = {
  level: NaN,
  cue: NaN,
  bed: NaN,
  lift: 0,
  calm: 0,
};

/** What a column keeps of all the frames inside it. */
const folded = (name: TColumn, was: number, now: number): number => {
  if (name === 'calm') {
    return Math.min(was, now);
  }
  return name === 'bed' || Number.isNaN(was) ? now : Math.max(was, now);
};

/**
 * The strip. Columns pass by the clock of the frames, so one that no frame
 * fell in (the page out of sight, the sound stopped) is empty and not the last
 * reading repeated.
 */
const createStrip = () => {
  const kept = Object.fromEntries(
    COLUMN_NAMES.map((name) => [
      name,
      new Float32Array(COLUMNS).fill(EMPTY[name]),
    ]),
  ) as Record<TColumn, Float32Array>;
  let began: number | undefined;
  let count = 0;
  return {
    step: (
      now: number,
      reading: Readonly<Record<TColumn, number>> | undefined,
    ) => {
      began ??= now;
      const passed = Math.floor((now - began) / COLUMN_MS);
      if (passed > 0) {
        const steps = Math.min(passed, COLUMNS);
        COLUMN_NAMES.forEach((name) => {
          kept[name].copyWithin(0, steps);
          kept[name].fill(EMPTY[name], COLUMNS - steps);
        });
        began += passed * COLUMN_MS;
        count += passed;
      }
      if (reading) {
        COLUMN_NAMES.forEach((name) => {
          const column = kept[name];
          column[COLUMNS - 1] = folded(
            name,
            column[COLUMNS - 1],
            reading[name],
          );
        });
      }
    },
    read: (now: number) => ({
      // Copies: they cross to a worker, which must not take the history.
      ...(Object.fromEntries(
        COLUMN_NAMES.map((name) => [name, kept[name].slice()]),
      ) as Record<TColumn, Float32Array>),
      count,
      phase: began === undefined ? 0 : Math.min(1, (now - began) / COLUMN_MS),
    }),
  };
};

const startFootstepsReader = (): TDeviceReader => {
  const strip = createStrip();
  const lights = {
    weight: createLight(),
    steps: createLight(),
    detail: createLight(),
    voice: createLight(),
    ambience: createLight(),
  };
  const figures = {
    saidLift: createFigure(),
    saidCalm: createFigure(),
    saidWeight: createFigure(),
    saidSteps: createFigure(),
    saidDetail: createFigure(),
    saidVoice: createFigure(),
    saidDuck: createFigure(),
    saidEnvironment: createFigure(),
  };
  const background = createSteadyReading('mean');
  let saidBed = NaN;
  let before: number | undefined;

  return (now, isPlaying) => {
    const elapsedMs =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_MS, Math.max(0, now - before));
    before = now;
    // A stopped engine leaves its last report standing: it is let go here.
    const report = isPlaying ? readDspFootstepsReport() : undefined;
    const game = isPlaying ? readDspGameReport() : undefined;
    const [weight = 0, steps = 0, detail = 0] = report?.liftDb ?? [];
    strip.step(
      now,
      report && {
        level: report.levelDb,
        cue: report.cueDb,
        bed: report.bedDb,
        lift: Math.max(weight, steps, detail),
        calm: report.calmDb,
      },
    );
    if (report) {
      saidBed = background.sample(now, report.bedDb) ?? saidBed;
    } else {
      background.reset();
      saidBed = NaN;
      Object.values(figures).forEach((figure) => figure.clear());
    }
    const said = (name: keyof typeof figures, value: number): number =>
      report ? figures[name].step(now, value, elapsedMs) : NaN;
    return {
      ...strip.read(now),
      weight: lights.weight(weight, elapsedMs),
      steps: lights.steps(steps, elapsedMs),
      detail: lights.detail(detail, elapsedMs),
      voice: lights.voice(game?.voice ?? 0, elapsedMs),
      ambience: lights.ambience(game?.ambience ?? 0, elapsedMs),
      saidLift: said('saidLift', Math.max(weight, steps, detail)),
      saidCalm: said('saidCalm', report?.calmDb ?? 0),
      saidBed,
      saidWeight: said('saidWeight', weight),
      saidSteps: said('saidSteps', steps),
      saidDetail: said('saidDetail', detail),
      saidVoice: said('saidVoice', game?.voiceDb ?? 0),
      saidDuck: said('saidDuck', game?.duckDb ?? 0),
      saidEnvironment: said('saidEnvironment', game?.environmentDb ?? 0),
    };
  };
};

export default startFootstepsReader;
