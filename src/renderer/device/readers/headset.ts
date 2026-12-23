/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readDspAnalyser, readDspSampleRate } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Headset correction's one reading for a device: what is playing, in
 * forty-eight bands of even width, nothing to one, for the light its drawings
 * put along the curve. The curves themselves are not readings: they change
 * when one is chosen, and are told as the page's state (`HeadsetHands.tsx`).
 */

const BANDS = 48;
const MIN_HZ = 20;
const MAX_HZ = 20_000;
const FLOOR_DB = -66;
const RANGE_DB = 54;
/** What music loses an octave, so that its top and its bass read alike. */
const TILT_DB = 3;
const FALL_S = 0.2;
/** A page that was out of sight comes back to a reading let go, not frozen. */
const LONGEST_FRAME_S = 0.5;

const OCTAVES = Math.log2(MAX_HZ / MIN_HZ);
const hzAt = (share: number): number => MIN_HZ * 2 ** (OCTAVES * share);

const startHeadsetReader = (): TDeviceReader => {
  const levels = new Float32Array(BANDS);
  let bins = new Float32Array(0);
  let before = 0;

  /** The loudest bin between two pitches; in the bass one bin holds several. */
  const loudest = (fromHz: number, toHz: number, binHz: number): number => {
    const last = bins.length - 1;
    const from = Math.min(last, Math.max(1, Math.ceil(fromHz / binHz)));
    const to = Math.min(last, Math.max(1, Math.floor(toHz / binHz)));
    if (to < from) {
      return bins[Math.min(last, Math.max(1, Math.round(fromHz / binHz)))];
    }
    let most = -Infinity;
    for (let bin = from; bin <= to; bin += 1) {
      most = Math.max(most, bins[bin]);
    }
    return most;
  };

  return (now, isPlaying) => {
    const analyser = isPlaying ? readDspAnalyser('master') : undefined;
    if (!analyser) {
      levels.fill(0);
      before = 0;
      return { spectrum: levels.slice() };
    }
    const seconds =
      before > 0 ? Math.min(LONGEST_FRAME_S, (now - before) / 1000) : 0;
    before = now;
    const kept = Math.exp(-seconds / FALL_S);
    if (bins.length !== analyser.frequencyBinCount) {
      bins = new Float32Array(analyser.frequencyBinCount);
    }
    analyser.getFloatFrequencyData(bins);
    const binHz = readDspSampleRate() / 2 / bins.length;
    for (let band = 0; band < BANDS; band += 1) {
      const db = loudest(hzAt(band / BANDS), hzAt((band + 1) / BANDS), binHz);
      const lifted = db + (TILT_DB * OCTAVES * band) / BANDS;
      const level = Math.max(0, Math.min(1, (lifted - FLOOR_DB) / RANGE_DB));
      levels[band] = Math.max(level, levels[band] * kept);
    }
    // A copy: it crosses to a worker, which must not take the levels itself.
    return { spectrum: levels.slice() };
  };
};

export default startHeadsetReader;
