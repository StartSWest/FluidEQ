/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { getEaseFactor } from '../../common/smoothing';
import halfLifeOfFrameStep from '../utils/frameStep';

/**
 * The needle's swing as a half-life: the 0.09 a frame it was tuned at on a
 * 60 Hz screen, held to that speed on a screen of any rate.
 */
const NEEDLE_HALF_LIFE_MS = halfLifeOfFrameStep(0.09);

/** Where a phase meter starts from: two channels that agree. */
export const PHASE_AT_REST = 1;

/**
 * Where the phase meter's needle stands next, on its way to the correlation
 * measured. Slow enough to be read at a glance: the figure moves twenty-three
 * times a second, and a needle that followed it exactly would be a blur.
 */
export const easePhaseNeedle = (
  shown: number,
  correlation: number,
  elapsedMs: number,
): number =>
  shown + (correlation - shown) * getEaseFactor(elapsedMs, NEEDLE_HALF_LIFE_MS);
