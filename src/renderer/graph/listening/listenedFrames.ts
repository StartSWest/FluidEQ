/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IChartPointData } from '../ChartController';
import type { ILiveFrame } from '../liveFrameReader';
import type { ILiveSound } from '../liveSound';
import { NO_POINTS, WAVEFORM_POINT_COUNT } from '../liveSpectrumFrames';
import type { IListenedAxes, IListenedFrame } from './listeningMessages';

/**
 * The listener's moments (`IListenedFrame`) as the frames every drawing reads
 * (`ILiveFrame`): on the page for the drawings that ask it, and in a drawing's
 * own thread for one that hears the sound itself (`ownHearing.ts`). One frame
 * is kept and written over by the next, as a reader's always was.
 */

const pointsOn = (axis: readonly number[]): IChartPointData[] =>
  axis.map((x) => ({ x, y: 0 }));

/** `heights` on `points`, whose objects are reused; none in silence. */
const raised = (
  points: IChartPointData[],
  heights: Float32Array | undefined,
): IChartPointData[] => {
  if (!heights) {
    return NO_POINTS;
  }
  heights.forEach((height, index) => {
    // eslint-disable-next-line no-param-reassign -- the frame's own points, overwritten by the next one as a reader's always were
    points[index].y = height;
  });
  return points;
};

export interface IListenedFramesOptions {
  axes: IListenedAxes;
  sampleRate: number;
  sound: ILiveSound;
  /** Something only worked out for whoever uses it has been used. */
  onUsed?: (part: 'fine' | 'figure') => void;
}

export const createListenedFrames = ({
  axes,
  sampleRate,
  sound,
  onUsed,
}: IListenedFramesOptions) => {
  const points = pointsOn(axes.points);
  const graphPoints = pointsOn(axes.graphPoints);
  const finePoints = pointsOn(axes.finePoints);
  let shown: IListenedFrame | undefined;
  const frame: ILiveFrame = {
    points: NO_POINTS,
    graphPoints: NO_POINTS,
    waveform: new Array<number>(WAVEFORM_POINT_COUNT).fill(0),
    audioMs: 0,
    channelPeaks: [],
    sampleRate,
    sound,
    readFine: () => {
      onUsed?.('fine');
      return raised(finePoints, shown?.finePoints);
    },
    readFigure: () => {
      onUsed?.('figure');
      return shown?.figure;
    },
  };
  /** `next` on the frame, which is handed back. */
  return (next: IListenedFrame): ILiveFrame => {
    shown = next;
    frame.audioMs = next.audioMs;
    frame.points = raised(points, next.points);
    frame.graphPoints = raised(graphPoints, next.graphPoints);
    for (let index = 0; index < next.waveform.length; index += 1) {
      frame.waveform[index] = next.waveform[index];
    }
    frame.channelPeaks = next.channelPeaks;
    frame.channelAverages = next.channelAverages;
    frame.channelSamples = next.channelSamples;
    frame.stereo = next.stereo;
    return frame;
  };
};
