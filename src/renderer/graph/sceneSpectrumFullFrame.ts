/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createSpectrumFullTexels,
  fillSpectrumFullFromBand,
  type TSpectrumFullData,
} from 'common/sceneSpectrumFull';

/**
 * The whole spectrum as a frame carries it (`ISceneFrame.spectrumFull`): the
 * texels on the full axis and which of them hold measured sound
 * (`common/sceneSpectrumFull.ts`).
 */
export interface ISceneSpectrumFull {
  texels: Uint8Array;
  data: TSpectrumFullData;
}

/**
 * What a frame hands a scene as its whole spectrum, for the shader path
 * (`sceneSpectrumFullGl.ts`), a 3D world (`world/worldInputs.ts`) and the
 * Studio's meters alike: the frame's own where its producer measured one,
 * and otherwise its 20 Hz to 20 kHz spectrum laid on the full axis with
 * nothing past it - so every producer that predates the input (a lamp, a
 * still, a recorded moment) still hands one, and never more than it heard.
 * The returned texels are this reader's own, rewritten by its next call.
 */
export const createSpectrumFullOfFrame = () => {
  const texels = createSpectrumFullTexels();
  return (frame: {
    spectrum: Uint8Array;
    spectrumFull?: ISceneSpectrumFull;
  }): ISceneSpectrumFull =>
    frame.spectrumFull ?? {
      texels,
      data: fillSpectrumFullFromBand(frame.spectrum, texels),
    };
};
