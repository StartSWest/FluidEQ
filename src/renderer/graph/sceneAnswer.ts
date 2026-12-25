/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createResponseState,
  isNeutralResponse,
  respond,
  respondTexels,
  type ISceneResponse,
} from 'common/sceneResponse';
import {
  SPECTRUM_FULL_TEXELS,
  createSpectrumFullTexels,
} from 'common/sceneSpectrumFull';
import { SPECTRUM_TEXELS } from 'common/sceneUniformContract';
import type { ISceneFrame } from './sceneGl';
import { createSpectrumTexels, createWaveformTexels } from './sceneUniforms';

/**
 * A scene's response (`sceneResponse.ts`), frame by frame, followed from
 * where it had got to: for the runner's tuner (`sceneTuner.ts`), and for the
 * scene's own worker while it hears the sound itself (`sceneHearing.ts`). It
 * writes into buffers of its own, so what it is given is never bent in place.
 */
export interface ISceneAnswer {
  apply: (
    shaped: ISceneFrame,
    response: ISceneResponse,
    deltaMs: number,
  ) => ISceneFrame;
  /** Forgets where it had got to: a different scene starts clean. */
  reset: () => void;
}

const heightsOf = (texels: Uint8Array, count: number) =>
  Float32Array.from({ length: count }, (_, at) => (texels[at] ?? 0) / 255);

export const createSceneAnswer = (
  /** A picture it goes on from: begun from nothing, it would sink and climb. */
  from?: ISceneFrame,
): ISceneAnswer => {
  let state = createResponseState(SPECTRUM_TEXELS);
  // Contract 11: the whole spectrum, bent as the spectrum is, followed from
  // where it had got to.
  let fullState = new Float32Array(SPECTRUM_FULL_TEXELS);
  if (from) {
    state = {
      level: from.level,
      bands: [...from.bands],
      spectrum: heightsOf(from.spectrum, SPECTRUM_TEXELS),
    };
    if (from.spectrumFull) {
      fullState = heightsOf(from.spectrumFull.texels, SPECTRUM_FULL_TEXELS);
    }
  }
  const answered = {
    spectrum: createSpectrumTexels(),
    waveform: createWaveformTexels(),
  };
  const answeredFull = createSpectrumFullTexels();
  /**
   * `shaped`'s whole spectrum through `response`, where its producer
   * measured one; absent, the program lays the spectrum the response has
   * already bent on the full axis (`sceneSpectrumFullFrame.ts`).
   */
  const respondFull = (
    shaped: ISceneFrame,
    response: ISceneResponse,
    deltaMs: number,
  ) => {
    if (!shaped.spectrumFull) {
      return {};
    }
    respondTexels(
      shaped.spectrumFull.texels,
      response,
      fullState,
      deltaMs,
      answeredFull,
    );
    return {
      spectrumFull: { texels: answeredFull, data: shaped.spectrumFull.data },
    };
  };
  return {
    apply: (shaped, response, deltaMs) =>
      isNeutralResponse(response)
        ? shaped
        : {
            ...shaped,
            ...respond(shaped, response, state, deltaMs, answered),
            ...respondFull(shaped, response, deltaMs),
          },
    reset: () => {
      state = createResponseState(SPECTRUM_TEXELS);
      fullState = new Float32Array(SPECTRUM_FULL_TEXELS);
    },
  };
};
