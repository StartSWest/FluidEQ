/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { isAnalysisStyle } from './graphAnalysis';
import { isSceneViewStyle } from './graphSceneViews';
import { canGraphFill } from './graphStyleForms';
import type { GraphStyle } from './graphStyles';

/**
 * WHICH OF THE STYLE EDITOR'S SETTINGS A FORM ACTUALLY READS, so the editor
 * shows those and no others (Ivan, 2026-12-08: "if no room for striked lets
 * not show those options, hide those options if not used", "same for other
 * options that are not for that standard viz"). A setting a form ignores
 * used to stay on screen, greyed or live, and moving it changed nothing.
 *
 * Read from the drawings themselves, page and engine alike (2026-12-08):
 * - The forms drawn as a body (every ordinary form, the scenes, and the
 *   measuring views drawn as spectra or rows of bars: analyzer, average,
 *   compare, mid & side, energy, RTA, notes) read Filled, and with it the
 *   fill's opacity or the outline's weight, and print the texture in the
 *   body (`paintSpectrum`, `barRows`, `anTexturedBody`, `lookBody`).
 * - A form made of marks has no inside (`canGraphFill`): weight only.
 * - The five below are no body at all, and none of them reads Filled:
 *   each takes the fill's opacity, the outline's weight, the texture and the
 *   channel split exactly where its drawing does.
 * - No measuring view reads Lit peaks: their held peaks are their own
 *   readings (the analyzer's peak, the RTA's caps), drawn whatever it says.
 */
interface IFigureSettings {
  fill: boolean;
  weight: boolean;
  texture: boolean;
  channels: boolean;
}

const FIGURES: Partial<Record<GraphStyle, IFigureSettings>> = {
  // A raster: each pixel's alpha is the fill's, and the texture is printed
  // in it, as loud as the picture is (`spectrogramView`, `spectrogramLook`).
  spectrogram: { fill: true, weight: false, texture: true, channels: true },
  // Opaque slices with a lit front line (`waterfallView`).
  waterfall: { fill: true, weight: true, texture: false, channels: true },
  // A history raster and its trace; one reading of the pair, never split.
  phase: { fill: true, weight: true, texture: false, channels: false },
  // A beam: its width, and one beam or two.
  scope: { fill: false, weight: true, texture: false, channels: true },
  // The panel's meters fill; its trace keeps its own widths.
  loudness: { fill: true, weight: false, texture: false, channels: false },
};

export interface ILookSettings {
  /** The Filled / Stroked choice, and the fill or the weight that follows it. */
  drawnAs: boolean;
  /** For a form with no such choice: whether it reads the fill's opacity. */
  fill: boolean;
  /** For a form with no such choice: whether it reads the outline's weight. */
  weight: boolean;
  /** For a form with no such choice: whether it prints the texture. */
  texture: boolean;
  channels: boolean;
  /** The finer reading, which the Analyzer alone has (`fineDetail`). */
  fineDetail: boolean;
  litPeaks: boolean;
  /**
   * The body's cut and light (`graphFinish.ts`): a form the page paints,
   * while Filled. The measuring views and the scenes the engine paints have
   * no body of the page's to cut.
   */
  finishBody: boolean;
  /** The beat's flare and the particles: every form the page paints. */
  finishMusic: boolean;
}

export const lookSettingsOf = (style: GraphStyle): ILookSettings => {
  const litPeaks = !isAnalysisStyle(style);
  const fineDetail = style === 'analyzer';
  const figure = FIGURES[style];
  if (figure) {
    return {
      drawnAs: false,
      ...figure,
      fineDetail,
      litPeaks,
      finishBody: false,
      finishMusic: false,
    };
  }
  // The page paints every form that is neither a measuring view nor a
  // scene the engine draws (`drawLiveTraceFrame`).
  const finishMusic = !isAnalysisStyle(style) && !isSceneViewStyle(style);
  if (!canGraphFill(style)) {
    return {
      drawnAs: false,
      fill: false,
      weight: true,
      texture: false,
      channels: true,
      fineDetail,
      litPeaks,
      finishBody: false,
      finishMusic,
    };
  }
  return {
    drawnAs: true,
    fill: true,
    weight: true,
    texture: true,
    channels: true,
    fineDetail,
    litPeaks,
    finishBody: finishMusic,
    finishMusic,
  };
};

/**
 * Whether a look prints its texture: in its body while Filled, or always
 * where the form has no Filled to choose (the spectrogram) - an older saved
 * look's Filled must not switch off a texture the editor offers it.
 */
export const printsLookTexture = (
  style: GraphStyle,
  filled: boolean,
): boolean => {
  const settings = lookSettingsOf(style);
  return settings.drawnAs ? filled : settings.texture;
};
