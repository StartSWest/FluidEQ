/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import type { IScenePack } from 'common/scenePacks';
import type { TFrequencyWindow } from '../graph/graphSceneZoom';
import { magnifiedPaper, studioPaper } from './studioPaper';
import { spectrumEndsOnScreen, windowedBand } from './studioSceneWindow';
import { ULTRA_WIDE_BAND } from './studioStageScreen';
import type { IStageView } from './useStageZoom';
import { studioSpectrumRect, type IStudioWave } from './studioWave';

/**
 * Where the stage puts the scene's spectrum and the graph's grid over it: the
 * band the scene is handed, the paper ruled over it when the grid is on, the
 * same paper on a closer look at the canvas, and where the spectrum's ends
 * stand on the screen, which a closer look at the frequencies is read
 * against (`useStudioSceneZoom.ts`).
 */

interface IStageBandInput {
  /** The graph's grid is laid over the scene. */
  isPapered: boolean;
  /** The ultra-wide window's graph is shown, whose band holds the grid. */
  isUltra: boolean;
  screen: { width: number; height: number };
  /** The closer look at the canvas (`useStageZoom.ts`). */
  view: IStageView;
  /** Whether that look moves the picture off its place. */
  zoomed: boolean;
  spectrumRange: IScenePack['spectrumRange'];
  wave: IStudioWave;
  /** The span the member's graph shows, from its View menu. */
  span: TFrequencyWindow;
  /** A graph scene's closer look at its frequencies, if it is taking one. */
  window: TFrequencyWindow | undefined;
}

export default function useStageBand({
  isPapered,
  isUltra,
  screen,
  view,
  zoomed,
  spectrumRange,
  wave,
  span,
  window,
}: IStageBandInput) {
  // In Ultra wide the graph is the band on its window, so its grid - and the
  // wave's place, which the grid's plot decides - is the band's.
  const paperWidth = isUltra
    ? Math.round(screen.width * ULTRA_WIDE_BAND.width)
    : screen.width;
  const paperHeight = isUltra
    ? Math.round(screen.height * ULTRA_WIDE_BAND.height)
    : screen.height;
  const paper = useMemo(
    () =>
      isPapered
        ? studioPaper(
            paperWidth,
            paperHeight,
            { spectrumRange },
            wave,
            window ?? span,
          )
        : undefined,
    [isPapered, paperWidth, paperHeight, spectrumRange, wave, window, span],
  );
  // The same rules on a closer look, where the picture under them is drawn.
  const shownPaper = useMemo(
    () => (paper ? magnifiedPaper(paper, view.scale) : undefined),
    [paper, view.scale],
  );
  // One array per band, not per render: the runner redraws whenever the band
  // it is handed changes identity.
  const gridless = useMemo(
    () => windowedBand(studioSpectrumRect({ spectrumRange }, wave), window),
    [spectrumRange, wave, window],
  );
  const spectrumRect = paper?.spectrumRect ?? gridless;
  // The box the band is measured in: the grid's paper, or with no grid the
  // panel the scene fills, which in Ultra wide is the graph's band too.
  const panelLeft = isUltra ? ULTRA_WIDE_BAND.left * screen.width : 0;
  return {
    paper,
    shownPaper,
    paperWidth,
    paperHeight,
    spectrumRect,
    ends: spectrumEndsOnScreen(spectrumRect, [panelLeft, paperWidth], {
      scale: view.scale,
      x: zoomed ? view.x : 0,
    }),
  };
}
