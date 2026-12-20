/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import {
  createSpectrumFullTexels,
  fillSpectrumFullTexels,
  spectrumFullDataFor,
} from 'common/sceneSpectrumFull';
import { SPECTRUM_END, SPECTRUM_START } from './graphFrequencyRanges';
import { sceneGainOfGraphPoint } from './liveGraphBand';
import { createSceneSlope, type ISpectrumPoint } from './sceneSlope';
import type { ISceneSpectrumFull } from './sceneSpectrumFullFrame';

/**
 * The whole spectrum a scene hears from the music playing here: the graphs'
 * own measurement (`liveGraphBand.ts`, the frame's `graphPoints`) - 10 Hz to
 * the lower of Nyquist and 30 kHz, each point a twelfth of an octave, the
 * bottom octaves read over the long window - put on the scene's forty
 * decibels and tipped by the analyser slope as `uSpectrum` is.
 *
 * The graphs' measurement and not the shared points', because the shared
 * points stop at 20 Hz and 20 kHz, and their 2048-point window cannot tell
 * 12 Hz from 40 Hz: a bin there is 23 Hz wide. The graph's line beside the
 * scene is drawn from these very points, so a tower and the line agree past
 * 20 Hz as well as inside it.
 *
 * Its own slope, not `uSpectrum`'s: the room a slope lets the spectrum down
 * by is judged on the points it tips, and the analyser's line judges it on
 * these (`readAnalysisView`), up to 30 kHz.
 */
const createLiveSpectrumFull = () => {
  const texels = createSpectrumFullTexels();
  const slope = createSceneSlope();
  const points: ISpectrumPoint[] = [];
  const heard: { texels: Uint8Array; data: ISceneSpectrumFull['data'] } = {
    texels,
    data: spectrumFullDataFor(SPECTRUM_START, SPECTRUM_END),
  };
  return {
    /**
     * This frame's whole spectrum from the graphs' points as they are drawn
     * (`writeGraphPoints`), measured at `sampleRate`; none at all is
     * silence across what that rate can carry. The texels are this reader's
     * own, rewritten by its next call.
     */
    read: (
      graphPoints: readonly ISpectrumPoint[],
      sampleRate: number,
      slopeDbPerOctave: number,
      deltaMs: number,
    ): ISceneSpectrumFull => {
      if (graphPoints.length === 0) {
        texels.fill(0);
        heard.data = spectrumFullDataFor(
          SPECTRUM_START,
          Math.min(SPECTRUM_END, sampleRate / 2),
        );
        return heard;
      }
      while (points.length < graphPoints.length) {
        points.push({ x: 0, y: 0 });
      }
      points.length = graphPoints.length;
      graphPoints.forEach((point, index) => {
        points[index].x = point.x;
        points[index].y = sceneGainOfGraphPoint(point.y);
      });
      heard.data = fillSpectrumFullTexels(
        slope.apply(points, slopeDbPerOctave, MIN_GAIN, MAX_GAIN, deltaMs),
        texels,
        MIN_GAIN,
        MAX_GAIN,
      );
      return heard;
    },
  };
};

export default createLiveSpectrumFull;
