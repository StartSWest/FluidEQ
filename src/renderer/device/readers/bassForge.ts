/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ANALYSIS_BASS_FORGE_BANDS } from '../../../common/dsp/analysisWire';
import { readDspBassForgeBands } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * Bass Forge's readings for a device: the eight bands of the low end as they
 * came in and as they go out, what `DspBassForgeGraph.tsx` draws its two runs
 * from.
 *
 * The engine measures twenty-three times a second, and a device draws at the
 * screen's rate: a flame or a piston that stood still for two frames of three
 * would be seen to step. So a band glides to each new measure, in less time
 * than the next one takes to come.
 */

const SILENT_DB = -120;
/** The most of a glide left when the next measure arrives, 43 ms on: a third. */
const GLIDE_MS = 36;

const createRun = () => {
  const shown = new Float32Array(ANALYSIS_BASS_FORGE_BANDS).fill(SILENT_DB);
  return {
    clear: () => shown.fill(SILENT_DB),
    // A copy: it crosses to a worker, which must not take the run itself.
    follow: (measured: readonly number[], share: number): Float32Array => {
      shown.forEach((was, band) => {
        const now = measured[band] ?? SILENT_DB;
        shown[band] = was + (now - was) * share;
      });
      return shown.slice();
    },
    read: () => shown.slice(),
  };
};

const startBassForgeReader = (): TDeviceReader => {
  const input = createRun();
  const output = createRun();
  let before: number | undefined;
  return (now, isPlaying) => {
    if (!isPlaying) {
      input.clear();
      output.clear();
      before = undefined;
      return { input: input.read(), output: output.read() };
    }
    const { inputDb, outputDb } = readDspBassForgeBands();
    // The first measure after silence is taken as it is: sound does not rise
    // out of the floor.
    const share =
      before === undefined
        ? 1
        : 1 - Math.exp(-Math.max(0, now - before) / GLIDE_MS);
    before = now;
    // One share for both runs: the distance between them is what was made, and
    // two glides of their own would draw some where there is none.
    return {
      input: input.follow(inputDb, share),
      output: output.follow(outputDb, share),
    };
  };
};

export default startBassForgeReader;
