/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * An output's own effects — its maker's software (THX, Nahimic, a sound
 * card's) and Windows' — as the Output card's switch shows them, from the
 * setup helper's own reading of that output (Ivan, 2026-12-02: "same way we
 * were able to disable mic brand FX ... disable headset branding FX, THX or
 * what ever thing comes with that headset software").
 *
 * Shown in two cases only. While they run beside the FluidEQ Engine, on an
 * output the engine is on and is the engine in use: taking them off anywhere
 * else would leave nothing processing that output. And for as long as they
 * are off, whatever engine is chosen now: what was taken off can always be
 * put back.
 */

import {
  FLUID_ENGINE_CLSID,
  type IFluidEngineEndpoint,
  type IOwnEffect,
  type TAudioEngine,
} from '../../common/audioEngine';

export interface IOutputOwnEffects {
  /** Whether there is anything to say about this output at all. */
  shown: boolean;
  /** Its own effects are running. */
  on: boolean;
  /** The effects that run, or the ones taken off. */
  effects: IOwnEffect[];
}

const HIDDEN: IOutputOwnEffects = { shown: false, on: false, effects: [] };

const isEngine = (effect: IOwnEffect) =>
  effect.clsid.toUpperCase() === FLUID_ENGINE_CLSID;

export const outputOwnEffects = (
  endpoint: IFluidEngineEndpoint | undefined,
  engine: TAudioEngine | null | undefined,
  /** Windows' "Audio enhancements" switch for the output: off, nothing runs. */
  effectsEnabled: boolean,
  /** The helper said it has the commands (`IFluidEngineStatus.outputOwnEffects`). */
  helperCanSwitch: boolean,
): IOutputOwnEffects => {
  // A helper without the commands still reports what runs on every output,
  // so its reading alone offered a switch whose every press failed (Ivan's
  // window, 2026-12-02, before the helper was rebuilt). Never without its
  // word. Nor with no reading: an output connected since the helper ran.
  if (!helperCanSwitch || !endpoint || endpoint.runs === undefined) {
    return HIDDEN;
  }
  const running = endpoint.runs.filter((effect) => !isEngine(effect));
  // Off only while none of them runs. A driver update can register its
  // effects again over a record: then they are on, and the switch takes them
  // off once more.
  if (endpoint.ownEffectsOff === true && running.length === 0) {
    return { shown: true, on: false, effects: endpoint.ownEffectsTaken ?? [] };
  }
  if (
    engine !== 'fluid' ||
    !endpoint.attached ||
    !effectsEnabled ||
    running.length === 0
  ) {
    return HIDDEN;
  }
  return { shown: true, on: true, effects: running };
};
