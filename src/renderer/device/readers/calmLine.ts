/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../../common/smoothing';

/**
 * The music as a device draws it, in half-lives: bars, lamps and flames, each
 * many times wider than a point of the page's graph, whose own rise of eight
 * milliseconds made them jump (Ivan, 2026-12-23: "all needs to be smooth no
 * super fast or gluchy").
 */
const MUSIC_RISE_MS = 45;
const MUSIC_FALL_MS = 180;

const createCalmLine = () => {
  let shown = new Float32Array(0);
  return {
    step(target: Float32Array, elapsedMs: number): Float32Array {
      if (shown.length !== target.length) {
        shown = target.slice();
        return target;
      }
      const rise = getEaseFactor(elapsedMs, MUSIC_RISE_MS);
      const fall = getEaseFactor(elapsedMs, MUSIC_FALL_MS);
      shown = shown.map(
        (was, point) =>
          was + (target[point] - was) * (target[point] > was ? rise : fall),
      );
      return shown.slice();
    },
    reset() {
      shown = new Float32Array(0);
    },
  };
};

export default createCalmLine;
