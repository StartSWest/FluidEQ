/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IEngineLatency, TLatencyStage } from 'common/engineHealth';
import type { TDspSection } from './sections';

/**
 * What each filter on the rail holds the sound back by, out of the very list
 * the page's own delay opens (`LatencyReadout`), so the rail and that list
 * can never say two things (Ivan, 2026-12-24: "show on each filter its
 * latency").
 */

/** The engine's stages behind one row; the Master's card holds two of them. */
const STAGES_OF: Partial<Record<TDspSection, readonly TLatencyStage[]>> = {
  normalizer: ['leveler'],
  headset: ['headset'],
  curve: ['curve'],
  denoise: ['restoration'],
  deEsser: ['deEsser'],
  dialogue: ['dialogue'],
  exciter: ['exciter'],
  bassForge: ['bassForge'],
  eq: ['linearEq'],
  knobEq: ['knobEq'],
  footsteps: ['footsteps'],
  bassPunch: ['bassPunch'],
  dimension: ['dimension'],
  room: ['room'],
  dynamics: ['dynamics'],
  maximizer: ['maximizer'],
  master: ['headroom', 'master'],
};

/** Which of the two layers of the main EQ on the rail play in linear phase. */
export interface ILinearLayers {
  curve: boolean;
  headset: boolean;
}

/**
 * The frames a filter that is on adds, or undefined while the engine does not
 * say: it is off, an older engine has not got it, or nothing is playing.
 *
 * Every layer in Linear is built into one filter, whose delay the engine says
 * once, under a group and not under the layer. On the rail it is said on each
 * layer that is in it: "0 ms" on a Curve in Linear would be a lie, and
 * turning either out of Linear alone does not take it away.
 */
export const railDelayFrames = (
  section: TDspSection,
  latency: IEngineLatency | undefined,
  linear: ILinearLayers,
): number | undefined => {
  const stages = STAGES_OF[section];
  const parts = latency?.parts.filter(({ stage }) => stages?.includes(stage));
  if (!latency || !parts || parts.length === 0) {
    return undefined;
  }
  const own = parts.reduce((sum, { frames }) => sum + frames, 0);
  const isLinear =
    (section === 'curve' && linear.curve) ||
    (section === 'headset' && linear.headset);
  return isLinear
    ? own +
        latency.parts.reduce(
          (most, { stage, frames }) =>
            stage === 'eqPhase' || stage === 'curvePhase'
              ? Math.max(most, frames)
              : most,
          0,
        )
    : own;
};
