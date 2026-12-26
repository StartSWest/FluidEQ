/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  LOUDNESS_HISTORY,
  LOUDNESS_SAMPLE_MS,
} from '../../dsp/masterLoudnessPlot';
import { createSteadyReading } from '../../dsp/steadyReading';
import {
  readDspHeadroomMeter,
  readDspLoudness,
  readDspPeak,
} from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Master's readings for a device: what `DspMasterGraph.tsx` reads, its
 * half minute in the same columns of a tenth of a second, and its figures,
 * four a second.
 *
 * Not `columns.ts`: a column here is where the loudness stood when it began,
 * and the deepest the limiter went since the one before. It also says how much
 * of the half minute has been heard, which a page just opened has none of.
 */

const SILENT_DB = -120;
/** How long the page keeps a peak that went over its ceiling, in columns. */
const PEAK_KEPT = 2_500 / LOUDNESS_SAMPLE_MS;
/** The longest a frame can last on the device's own clock (`DeviceBoard`). */
const LONGEST_FRAME_MS = 100;
/** A tenth of a second is no binary fraction: a column must not begin late. */
const NEARLY = 1e-6;

const amplitudeDb = (value: number): number =>
  value > 1e-6 ? 20 * Math.log10(value) : SILENT_DB;

/** One history, oldest first. */
const createHistory = (length: number) => {
  const kept = new Float32Array(length);
  return {
    add: (value: number) => {
      kept.copyWithin(0, 1);
      kept[length - 1] = value;
    },
    /** The newest so many. A copy: it crosses to a worker. */
    last: (count: number): Float32Array => kept.slice(length - count),
  };
};

/** A figure that keeps what it said until its next quarter is over. */
const createFigure = (kind: Parameters<typeof createSteadyReading>[0]) => {
  const reading = createSteadyReading(kind);
  let said = NaN;
  return {
    add: (now: number, value: number) => {
      said = reading.sample(now, value) ?? said;
    },
    said: (): number => said,
    reset: () => {
      reading.reset();
      said = NaN;
    },
  };
};

const startMasterReader = (): TDeviceReader => {
  const momentary = createHistory(LOUDNESS_HISTORY);
  const shortTerm = createHistory(LOUDNESS_HISTORY);
  const held = createHistory(LOUDNESS_HISTORY);
  const peaks = createHistory(LOUDNESS_HISTORY);
  const figures = {
    momentary: createFigure('mean'),
    shortTerm: createFigure('mean'),
    truePeak: createFigure('peak'),
  };
  let filled = 0;
  /** Milliseconds of sound, which the columns are cut by. */
  let clock = 0;
  let before: number | undefined;
  let column: number | undefined;
  /** The deepest and the highest since the last column, never the last ones. */
  let deepest = 0;
  let highest = SILENT_DB;

  const clear = () => {
    filled = 0;
    before = undefined;
    column = undefined;
    deepest = 0;
    highest = SILENT_DB;
    Object.values(figures).forEach((figure) => figure.reset());
  };

  return (now, isPlaying) => {
    if (!isPlaying) {
      // Two moments joined would read as one: the strip begins again.
      clear();
    } else {
      clock += Math.min(
        LONGEST_FRAME_MS,
        before === undefined ? 0 : now - before,
      );
      before = now;
      const loudness = readDspLoudness();
      const headroom = readDspHeadroomMeter();
      const output = amplitudeDb(readDspPeak());
      deepest = Math.max(deepest, -headroom.gainReductionDb);
      highest = Math.max(highest, output, headroom.inputTruePeakDb);
      const newest = Math.floor(clock / LOUDNESS_SAMPLE_MS + NEARLY);
      const passed = column === undefined ? 1 : newest - column;
      column = newest;
      for (let step = 0; step < passed; step += 1) {
        momentary.add(loudness.momentaryLufs);
        shortTerm.add(loudness.shortTermLufs);
        held.add(deepest);
        peaks.add(highest);
        filled = Math.min(LOUDNESS_HISTORY, filled + 1);
      }
      if (passed > 0) {
        deepest = 0;
        highest = SILENT_DB;
      }
      figures.momentary.add(now, loudness.momentaryLufs);
      figures.shortTerm.add(now, loudness.shortTermLufs);
      figures.truePeak.add(now, output);
    }
    const { integratedLufs, rangeLu } = readDspLoudness();
    return {
      clock: clock / 1000,
      momentary: momentary.last(filled),
      shortTerm: shortTerm.last(filled),
      held: held.last(filled),
      'said.momentary': figures.momentary.said(),
      'said.shortTerm': figures.shortTerm.said(),
      integrated: isPlaying ? integratedLufs : NaN,
      rangeLu: isPlaying ? rangeLu : NaN,
      truePeak: figures.truePeak.said(),
      peakHeld: Math.max(highest, ...peaks.last(Math.min(filled, PEAK_KEPT))),
    };
  };
};

export default startMasterReader;
