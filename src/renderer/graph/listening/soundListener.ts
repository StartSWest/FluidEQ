/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { soundHistorySamples } from 'common/soundHops';
import type { ICaptureBlock } from '../../audio/captureBlocks';
import { createAxisCells } from '../../utils/axisCells';
import type { IChartPointData } from '../ChartController';
import { createFineAxis } from '../fineBand';
import { layGraphBand, lowBandFftSize } from '../liveGraphBand';
import { createLiveFrameReader } from '../liveFrameReader';
import { createLiveSound } from '../liveSound';
import {
  FFT_SIZE,
  LEVEL_FFT_SIZE,
  createFrequencyAxis,
} from '../liveSpectrumFrames';
import { createFigureSpectrum, figureWindow } from '../../waveFigureSpectrum';
import type {
  IListenedAxes,
  IListenedFrame,
  TListenedParts,
} from './listeningMessages';
import { createSampleAnalyser, createSampleRing } from './sampleAnalyser';

/**
 * The live sound read away from the page: the page's own reader
 * (`liveFrameReader.ts`) and its own hearing (`liveSound.ts`), over the
 * samples themselves instead of the browser's analysers. One reading of the
 * music in two places, so nothing drawn from it can part.
 */
export interface ISoundListener {
  axes: IListenedAxes;
  hear: (block: ICaptureBlock) => void;
  /** How much sound it has heard, on the capture's clock. */
  heardMs: () => number;
  /** The moment as it is now, with the parts asked for. */
  frame: (parts: TListenedParts) => IListenedFrame;
}

const heightsOf = (
  points: readonly IChartPointData[],
): Float32Array | undefined =>
  points.length === 0 ? undefined : Float32Array.from(points, ({ y }) => y);

/** Every read is a moment of its own: there is no screen here to share one in. */
const NO_SCREEN = (): undefined => undefined;

export const createSoundListener = (
  sampleRate: number,
  channels: 1 | 2,
): ISoundListener => {
  const lowSize = lowBandFftSize(sampleRate);
  const history = soundHistorySamples(sampleRate);
  // What an analyser hears of two channels: their sum, halved.
  const folded = createSampleRing(Math.max(FFT_SIZE, lowSize));
  const sides = [0, 1].map(() =>
    createSampleRing(
      Math.max(history, LEVEL_FFT_SIZE, figureWindow(sampleRate)),
    ),
  );
  const spectrum = createFigureSpectrum();
  const newest = sides.map(() => new Float32Array(figureWindow(sampleRate)));
  const readFigure = () => {
    sides.forEach((side, index) => side.read(newest[index]));
    return spectrum.read(newest[0], newest[1], sampleRate).slice();
  };
  let sum = new Float32Array(0);
  const context = {
    sampleRate,
    get currentTime() {
      return folded.heard() / sampleRate;
    },
  };
  const heardMs = () => context.currentTime * 1_000;
  const axis = createFrequencyAxis(sampleRate);
  const graph = layGraphBand(
    createSampleAnalyser(folded, lowSize, context),
    sampleRate,
    FFT_SIZE,
  );
  const sound = createLiveSound(
    {
      left: createSampleAnalyser(sides[0], history, context),
      right: createSampleAnalyser(sides[1], history, context),
    },
    heardMs,
    NO_SCREEN,
  );
  const trackReference: { current: number | undefined } = {
    current: undefined,
  };
  const reader = createLiveFrameReader({
    analyser: createSampleAnalyser(folded, FFT_SIZE, context),
    channelAnalysers: sides
      .slice(0, channels)
      .map((side) => createSampleAnalyser(side, LEVEL_FFT_SIZE, context)),
    axis,
    cells: createAxisCells(axis, sampleRate, FFT_SIZE),
    graph,
    trackReference,
    audioTimeMs: heardMs,
    // The page's pump lets its own scale fall, a step a tick; here nothing
    // else does.
    releaseReference: () => true,
    frameStamp: NO_SCREEN,
  });
  return {
    axes: {
      points: axis,
      graphPoints: graph.axis,
      finePoints: createFineAxis(graph.axis),
    },
    heardMs,
    hear: ({ channels: carried, frames, pcm }) => {
      if (sum.length !== frames) {
        sum = new Float32Array(frames);
      }
      for (let index = 0; index < frames; index += 1) {
        sum[index] =
          (pcm[index * carried] + pcm[index * carried + carried - 1]) / 2;
      }
      folded.push(sum, 0, 1, frames);
      sides[0].push(pcm, 0, carried, frames);
      sides[1].push(pcm, carried - 1, carried, frames);
    },
    frame: ({ music, fine, figure }) => {
      const read = reader.read();
      return {
        audioMs: read.audioMs,
        reference: trackReference.current,
        points: heightsOf(read.points),
        graphPoints: heightsOf(read.graphPoints),
        finePoints: fine ? heightsOf(read.readFine?.() ?? []) : undefined,
        waveform: Float32Array.from(read.waveform),
        channelPeaks: [...read.channelPeaks],
        channelAverages: [...(read.channelAverages ?? [])],
        channelSamples: (read.channelSamples ?? []).map((samples) =>
          samples.slice(),
        ),
        stereo: read.stereo && [...read.stereo],
        music: music ? sound.music() : undefined,
        figure: figure ? readFigure() : undefined,
      };
    },
  };
};
