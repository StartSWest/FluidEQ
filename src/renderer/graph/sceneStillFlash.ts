/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createFlashMeter,
  createFlashTally,
  type IFlashSummary,
} from './sceneFlashMeter';
import { watchDraws, type IBuiltScene } from './sceneStillKeep';
import type {
  TSceneStillRefusal,
  TSceneStillRequest,
} from './sceneStillMessages';
import { createSceneTuner } from './sceneTuner';

/**
 * The flash measurement as the scene still worker runs it
 * (`sceneStill.worker.ts`): the demo song's frames played through the
 * scene's own response and at its controls' values, as the graph would draw
 * them and as the showcase pictures are drawn (`sceneShowcaseRun.ts`), each
 * drawn under the same watch as a picture's frames, read back in the task
 * that drew it and handed to the meter.
 */

/** Progress is told every this many frames: a second of music. */
const PROGRESS_EVERY = 30;
const FALLBACK_STEP_MS = 1000 / 30;

export interface IStillFlashResult {
  summary?: IFlashSummary;
}

export const measureBuiltFlashing = async (
  built: IBuiltScene,
  request: Extract<TSceneStillRequest, { kind: 'flash' }>,
  refuse: (reason: TSceneStillRefusal) => void,
  progress: (framesDone: number, framesTotal: number) => void,
): Promise<IStillFlashResult> => {
  const { gl, program } = built;
  const { pack, frames, width, height, daylight } = request;
  const watch = watchDraws(gl, program, refuse);
  const meter = createFlashMeter(width, height);
  const tally = createFlashTally();
  const pixels = new Uint8Array(width * height * 4);
  const tuner = createSceneTuner();
  const base = Object.fromEntries(
    pack.params.map((param) => [param.id, param.value]),
  );
  try {
    for (let index = 0; index < frames.length; index += 1) {
      const heard = frames[index];
      const stepMs = heard.deltaMs ?? FALLBACK_STEP_MS;
      const frame = tuner.apply(heard, stepMs, pack, base, undefined, daylight);
      if (!watch(frame, width, height)) {
        return {};
      }
      // Read in the task that drew it: without a preserved buffer the frame
      // is only guaranteed to be there until this task ends.
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      const reading = meter.frame(pixels, stepMs);
      tally.add(reading, heard.musicSeconds ?? heard.timeSeconds);
      if ((index + 1) % PROGRESS_EVERY === 0 || index === frames.length - 1) {
        progress(index + 1, frames.length);
      }
    }
  } finally {
    program.dispose();
  }
  return { summary: tally.summary() };
};
