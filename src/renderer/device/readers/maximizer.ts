/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import createMaximizerReadout from '../../dsp/maximizerReadout';
import { readDspMaximizerReduction, readDspPeak } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';
import { createColumns } from './columns';

/**
 * The Maximizer's readings for a device: what `DspMaximizerGraph.tsx` reads,
 * with its falls and its quarter-second figures, and the last six seconds in
 * columns of fifty milliseconds.
 */

const COLUMNS = 120;
const COLUMN_MS = 50;
const SILENT_DB = -120;
/** The graph's own: how fast a held reduction lets go, a frame at a time. */
const FALL_PER_FRAME = 0.82;
const HOLD_FALL_DB = 0.035;
const FRAME_MS = 1000 / 60;

const levelOf = (peak: number): number =>
  peak > 1e-6 ? 20 * Math.log10(peak) : SILENT_DB;

const startMaximizerReader = (): TDeviceReader => {
  const levels = createColumns(COLUMNS, COLUMN_MS, SILENT_DB);
  const depths = createColumns(COLUMNS, COLUMN_MS, 0);
  const readout = createMaximizerReadout();
  let before = 0;
  let live = 0;
  let peak = 0;
  let figures = { reductionDb: 0, peakHoldDb: 0, outputDb: SILENT_DB };
  return (now, isPlaying) => {
    const level = isPlaying ? levelOf(readDspPeak()) : SILENT_DB;
    const depth = isPlaying ? Math.abs(readDspMaximizerReduction()) : 0;
    const frames = before > 0 ? Math.min(30, (now - before) / FRAME_MS) : 1;
    before = now;
    const kept = FALL_PER_FRAME ** frames;
    live = depth > live ? depth : live * kept + depth * (1 - kept);
    peak = Math.max(live, peak - HOLD_FALL_DB * frames);
    levels.add(now, level);
    depths.add(now, depth);
    figures =
      readout.sample(now, {
        reductionDb: depth,
        peakHoldDb: peak,
        outputDb: level,
      }) ?? figures;
    return {
      levels: levels.read(),
      depths: depths.read(),
      live,
      peak,
      reduction: figures.reductionDb,
      hold: figures.peakHoldDb,
      output: isPlaying ? figures.outputDb : NaN,
    };
  };
};

export default startMaximizerReader;
