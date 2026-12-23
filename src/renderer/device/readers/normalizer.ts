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
import { createColumns } from './columns';

/**
 * The Normalizer's readings for a device: what `DspNormalizerReadouts.tsx`
 * reads, with its bars' fall and its quarter-second figures.
 *
 * Each level is given twice. The plain name is what a needle or a bar follows;
 * `said.<name>` is the same level as a figure, which stands for a quarter of a
 * second, so that a device can write it and it can be read.
 */

/** The page's own (`DspNormalizerReadouts.tsx`): a peak meter's fall. */
const BAR_FALL_DB_PER_SECOND = 26;
const SILENT_DB = -120;
/** At or under this a short-term loudness is a window not yet full. */
const NO_LOUDNESS_LUFS = -100;
/** The last two minutes, for a device that writes the song down. */
const HISTORY_COLUMNS = 80;
const HISTORY_COLUMN_MS = 1500;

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

const startNormalizerReader = (): TDeviceReader => {
  const falls = CHANNELS.map(() => createMeterFall(BAR_FALL_DB_PER_SECOND));
  const peaks = CHANNELS.map(() => createFigure('peak'));
  const loudIn = createFigure('mean');
  const loudOut = createFigure('mean');
  const gain = createFigure('mean');
  const truePeak = createFigure('peak');
  const pastIn = createColumns(HISTORY_COLUMNS, HISTORY_COLUMN_MS, SILENT_DB);
  const pastOut = createColumns(HISTORY_COLUMNS, HISTORY_COLUMN_MS, SILENT_DB);
  const heard = (past: Float32Array): Float32Array =>
    past.map((value) => (value > NO_LOUDNESS_LUFS ? value : NaN));

  return (now, isPlaying) => {
    const meter = readDspNormalizerMeter();
    const readings: Record<string, TDeviceReading> = {
      // The gain stands while nothing plays: a file's is chosen before it does.
      gain: meter.appliedGainDb,
      'said.gain': gain.say(now, meter.appliedGainDb),
      levelState: meter.levelState ?? NaN,
      fileDone: readDspInputAnalysis().fraction,
    };
    // The meter keeps its last levels through a pause; a device at rest shows
    // none.
    const inputLufs = isPlaying ? (meter.inputLufs ?? NaN) : NaN;
    const outputLufs = isPlaying ? (meter.outputLufs ?? NaN) : NaN;
    const inputTruePeak = isPlaying ? (meter.inputTruePeakDb ?? NaN) : NaN;
    if (!isPlaying) {
      falls.forEach((fall) => fall.reset());
      [...peaks, loudIn, loudOut, truePeak].forEach((each) => each.reset());
    } else if (Number.isFinite(inputLufs) && Number.isFinite(outputLufs)) {
      pastIn.add(now, inputLufs);
      pastOut.add(now, outputLufs);
    }
    const levels = [...meter.inputPeaks, ...meter.outputPeaks];
    CHANNELS.forEach((name, at) => {
      const level = isPlaying ? peakDb(levels[at]) : NaN;
      // Linear, as the engine gives it, from where the bar has fallen to.
      readings[name] = isPlaying ? 10 ** (falls[at].step(now, level) / 20) : 0;
      readings[`said.${name}`] = peaks[at].say(now, level);
    });
    return {
      ...readings,
      inputLufs,
      outputLufs,
      truePeak: inputTruePeak,
      'said.inputLufs': loudIn.say(now, inputLufs),
      'said.outputLufs': loudOut.say(now, outputLufs),
      'said.truePeak': truePeak.say(now, inputTruePeak),
      loudIn: heard(pastIn.read()),
      loudOut: heard(pastOut.read()),
    };
  };
};

export default startNormalizerReader;
