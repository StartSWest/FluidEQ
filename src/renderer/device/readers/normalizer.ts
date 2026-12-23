/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createMeterFall,
  createSteadyReading,
  type ISteadyReading,
} from '../../dsp/steadyReading';
import { readDspInputAnalysis, readDspNormalizerMeter } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';
import type { TDeviceReading } from '../devicePiece';

/**
 * The Normalizer's readings for a device: what `DspNormalizerReadouts.tsx`
 * reads, with its bars' fall and its quarter-second figures.
 *
 * Nothing here is the frame's own value: the engine's readings come a block at
 * a time, and drawn as they come a needle steps (Ivan, 2026-12-23: "all needs
 * to be smooth"). Each level is given for what it is drawn with:
 *
 * - the plain name is what a needle or a bar follows, eased between readings;
 * - `said.<name>` is the same level as a figure, which stands for a quarter
 *   of a second, so that a device can write it and it can be read;
 * - `calm.<channel>`, in dB, is what something heavy follows: a tape of
 *   figures that runs past a mark. It goes to the figure in force, so that the
 *   tape and the number written over it agree.
 */

/** The page's own (`DspNormalizerReadouts.tsx`): a peak meter's fall. */
const BAR_FALL_DB_PER_SECOND = 26;
const SILENT_DB = -120;
/** At or under this a short-term loudness is a window not yet full. */
const NO_LOUDNESS_LUFS = -100;
/** The last two minutes, for a device that writes the song down. */
const HISTORY_COLUMNS = 80;
const HISTORY_COLUMN_MS = 1500;

/** How long an eased reading takes to go most of its way, in seconds. */
const NEEDLE_S = 0.22;
const BAR_S = 0.05;
const CALM_S = 0.35;
/** Every scale begins here: a rise out of silence does too. */
const FLOOR_DB = -60;
/** A frame that took longer is a window that was away, not a slow one. */
const LONGEST_FRAME_S = 0.1;

const CHANNELS = ['inL', 'inR', 'outL', 'outR'] as const;

const peakDb = (peak: number): number =>
  peak > 0.000001 ? 20 * Math.log10(peak) : SILENT_DB;

/** A figure that keeps what it said until its next quarter is over. */
const createFigure = (kind: Parameters<typeof createSteadyReading>[0]) => {
  const reading: ISteadyReading = createSteadyReading(kind);
  let said = NaN;
  return {
    say: (now: number, value: number): number => {
      said = reading.sample(now, value) ?? said;
      return said;
    },
    reset: () => {
      reading.reset();
      said = NaN;
    },
  };
};

/** A reading eased twice over, so that it has no corner where it turns. */
const createEase = (seconds: number) => {
  let first = NaN;
  let second = NaN;
  return {
    step: (target: number, elapsed: number): number => {
      const share = 1 - Math.exp((-2 * elapsed) / seconds);
      // The first reading has nothing to come from, and none is no level.
      first = Number.isFinite(first)
        ? first + (target - first) * share
        : target;
      second = Number.isFinite(second)
        ? second + (first - second) * share
        : first;
      return second;
    },
    reset: () => {
      first = NaN;
      second = NaN;
    },
  };
};

/**
 * What was heard, oldest first: the mean of every column, read between two of
 * them by how far the next has come, so that the past slides by and does not
 * step once in a second and a half. NaN where nothing was heard.
 */
const createPast = () => {
  // One more than is read: the last two are what the newest place lies between.
  const kept = new Float32Array(HISTORY_COLUMNS + 1).fill(NaN);
  let began: number | undefined;
  let sum = 0;
  let count = 0;
  return {
    add: (now: number, value: number) => {
      began ??= now;
      const passed = Math.floor((now - began) / HISTORY_COLUMN_MS);
      if (passed > 0) {
        const steps = Math.min(passed, kept.length);
        kept.copyWithin(0, steps);
        // A gap (the page out of sight) is silence and not the last reading.
        kept.fill(NaN, kept.length - steps);
        began += passed * HISTORY_COLUMN_MS;
        sum = 0;
        count = 0;
      }
      if (value > NO_LOUDNESS_LUFS) {
        sum += value;
        count += 1;
        kept[kept.length - 1] = sum / count;
      }
    },
    read: (now: number): Float32Array => {
      const share =
        began === undefined
          ? 0
          : Math.min(1, Math.max(0, (now - began) / HISTORY_COLUMN_MS));
      return Float32Array.from({ length: HISTORY_COLUMNS }, (_, at) => {
        const [from, to] = [kept[at], kept[at + 1]];
        // Beside a silence there is nothing to slide from.
        return Number.isNaN(from) || Number.isNaN(to)
          ? from
          : from + (to - from) * share;
      });
    },
  };
};

const startNormalizerReader = (): TDeviceReader => {
  const falls = CHANNELS.map(() => createMeterFall(BAR_FALL_DB_PER_SECOND));
  const bars = CHANNELS.map(() => createEase(BAR_S));
  const calms = CHANNELS.map(() => createEase(CALM_S));
  const needles = {
    inputLufs: createEase(NEEDLE_S),
    outputLufs: createEase(NEEDLE_S),
    truePeak: createEase(NEEDLE_S),
  };
  const gainNeedle = createEase(NEEDLE_S);
  const peaks = CHANNELS.map(() => createFigure('peak'));
  const loudIn = createFigure('mean');
  const loudOut = createFigure('mean');
  const gain = createFigure('mean');
  const truePeak = createFigure('peak');
  // The word for what it is doing, held as a figure is: of a quarter's states
  // the furthest on, so that "Limited" for one block is seen and does not blink.
  const state = createFigure('peak');
  const pastIn = createPast();
  const pastOut = createPast();
  let before: number | undefined;

  return (now, isPlaying) => {
    const meter = readDspNormalizerMeter();
    const elapsed =
      before === undefined
        ? 0
        : Math.min(LONGEST_FRAME_S, Math.max(0, (now - before) / 1000));
    before = now;
    if (!isPlaying) {
      // At rest a device is drawn once and not frame after frame: what is
      // set stands at its value at once.
      [gainNeedle, gain, state].forEach((each) => each.reset());
    }
    const readings: Record<string, TDeviceReading> = {
      // The gain stands while nothing plays: a file's is chosen before it does.
      gain: gainNeedle.step(meter.appliedGainDb, elapsed),
      'said.gain': gain.say(now, meter.appliedGainDb),
      levelState: state.say(now, meter.levelState ?? NaN),
      fileDone: readDspInputAnalysis().fraction,
    };
    // The meter keeps its last levels through a pause; a device at rest shows
    // none.
    const inputLufs = isPlaying ? (meter.inputLufs ?? NaN) : NaN;
    const outputLufs = isPlaying ? (meter.outputLufs ?? NaN) : NaN;
    const inputTruePeak = isPlaying ? (meter.inputTruePeakDb ?? NaN) : NaN;
    if (!isPlaying) {
      [
        ...falls,
        ...bars,
        ...calms,
        ...Object.values(needles),
        ...peaks,
        loudIn,
        loudOut,
        truePeak,
      ].forEach((each) => each.reset());
    } else if (Number.isFinite(inputLufs) && Number.isFinite(outputLufs)) {
      pastIn.add(now, inputLufs);
      pastOut.add(now, outputLufs);
    }
    const levels = [...meter.inputPeaks, ...meter.outputPeaks];
    CHANNELS.forEach((name, at) => {
      const level = isPlaying ? peakDb(levels[at]) : NaN;
      const said = peaks[at].say(now, level);
      readings[`said.${name}`] = said;
      if (!isPlaying) {
        readings[name] = 0;
        readings[`calm.${name}`] = NaN;
        return;
      }
      const shown = Math.max(FLOOR_DB, falls[at].step(now, level));
      // Linear, as the engine gives it, from where the bar stands.
      readings[name] = 10 ** (bars[at].step(shown, elapsed) / 20);
      readings[`calm.${name}`] = calms[at].step(
        Math.max(FLOOR_DB, said),
        elapsed,
      );
    });
    return {
      ...readings,
      inputLufs: needles.inputLufs.step(inputLufs, elapsed),
      outputLufs: needles.outputLufs.step(outputLufs, elapsed),
      truePeak: needles.truePeak.step(inputTruePeak, elapsed),
      'said.inputLufs': loudIn.say(now, inputLufs),
      'said.outputLufs': loudOut.say(now, outputLufs),
      'said.truePeak': truePeak.say(now, inputTruePeak),
      loudIn: pastIn.read(now),
      loudOut: pastOut.read(now),
    };
  };
};

export default startNormalizerReader;
