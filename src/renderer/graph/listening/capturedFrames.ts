/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createEnergyState, readEnergy } from 'common/spectrumEnergy';
import { CAPTURE_PROCESSOR } from '../../audio/outputMirror';
import { reportError } from '../../utils/logger';
import type { IChartPointData } from '../ChartController';
import {
  connectLiveFrameReader,
  disconnectReader,
  type ILiveFrame,
  type TLiveFrameReading,
} from '../liveFrameReader';
import {
  connectSoundAnalysers,
  createLiveSound,
  type ILiveSound,
} from '../liveSound';
import { NO_POINTS, WAVEFORM_POINT_COUNT } from '../liveSpectrumFrames';
import { hearWorkerErrors } from '../workerErrorHearing';
import {
  LISTENED_PARTS,
  type IListenedAxes,
  type IListenedFrame,
  type TFromListener,
  type TListenedParts,
  type TToListener,
} from './listeningMessages';

/**
 * The live sound for the page's drawings, read in a worker
 * (`soundListener.worker.ts`): `read` hands over the newest moment there is,
 * and costs a copy of its numbers.
 */
export interface ICapturedFrames {
  /** The newest moment; none before the first one has come. */
  read: () => ILiveFrame | undefined;
  close: () => void;
}

/**
 * How often the worker is told somebody is still drawing. On the sound's
 * clock, as everything here is, and a tenth of what it waits before it stops
 * (`ASKED_FOR_MS`), so a page held for half a second is not taken for gone.
 */
const ASK_EVERY_MS = 100;

/**
 * As the audio thread renders it. That thread works in bursts, some ten
 * milliseconds of sound at once: in larger blocks the last part of each burst
 * waited for the next, and what was drawn stood 11 ms behind.
 */
const BLOCK_FRAMES = 128;

const startWorker = () =>
  new Worker(
    new URL(
      process.env.NODE_ENV === 'production'
        ? './sound-listener.js'
        : '/sound-listener.dev.js',
      window.location.href,
    ),
  );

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

/** The capture's samples from the audio thread to `blocks`, and their end. */
const tapInto = (
  context: AudioContext,
  source: AudioNode,
  blocks: MessagePort,
) => {
  // Two channels always, as the drawings hear them (`connectSoundAnalysers`).
  const input = context.createGain();
  input.channelCount = 2;
  input.channelCountMode = 'explicit';
  input.channelInterpretation = 'speakers';
  const tap = new AudioWorkletNode(context, CAPTURE_PROCESSOR, {
    numberOfInputs: 1,
    numberOfOutputs: 1,
    outputChannelCount: [1],
  });
  // Silent, and joined to the output: a node nothing pulls is never run.
  const mute = context.createGain();
  mute.gain.value = 0;
  source.connect(input);
  input.connect(tap).connect(mute).connect(context.destination);
  tap.port.postMessage(
    {
      kind: 'attach',
      port: blocks,
      blockFrames: BLOCK_FRAMES,
      hearsSilence: true,
    },
    [blocks],
  );
  return () => {
    // Told to close, or its context keeps it running with nobody listening.
    tap.port.postMessage({ kind: 'close' });
    disconnectReader(source, input);
    input.disconnect();
    tap.disconnect();
    mute.disconnect();
  };
};

const listenInWorker = (
  context: AudioContext,
  source: AudioNode,
  { channelAnalysers, trackReference }: TLiveFrameReading,
  onFailed: (reason: string) => void,
): ICapturedFrames => {
  const worker = startWorker();
  const hearing = hearWorkerErrors('sound listener');
  const line = new MessageChannel();
  const tell = (message: TToListener, given: Transferable[] = []) =>
    worker.postMessage(message, given);

  let axes: IListenedAxes | undefined;
  let latest: IListenedFrame | undefined;
  let shown: IListenedFrame | undefined;
  let frame: ILiveFrame | undefined;
  let points: IChartPointData[] = [];
  let graphPoints: IChartPointData[] = [];
  let finePoints: IChartPointData[] = [];
  /** What has been used since the last asking, and what that one asked. */
  let wants: TListenedParts = { music: false, fine: false, figure: false };
  let asked: { at: number; parts: TListenedParts } | undefined;

  // The sound's hops one by one are for a drawing that measures them its own
  // way (the Studio's Bass, Mids and Treble, each alone): read on the page
  // as they were, by whoever asks and only from then on.
  let hops: ILiveSound | undefined;
  let hopsInput: AudioNode | undefined;
  let music = readEnergy(createEnergyState());
  const sound: ILiveSound = {
    music: () => {
      wants.music = true;
      return music;
    },
    take: (cursor) => {
      if (!hops) {
        const analysers = connectSoundAnalysers(context, source);
        hopsInput = analysers.input;
        hops = createLiveSound(analysers);
      }
      return hops.take(cursor);
    },
  };

  const ask = () => {
    const at = context.currentTime * 1_000;
    const before = asked;
    const isNews =
      before === undefined ||
      LISTENED_PARTS.some((part) => wants[part] && !before.parts[part]);
    if (!isNews && at - before.at < ASK_EVERY_MS) {
      return;
    }
    asked = { at, parts: wants };
    tell({ kind: 'ask', parts: wants });
    wants = { music: false, fine: false, figure: false };
  };

  const show = (next: IListenedFrame) => {
    shown = next;
    music = next.music ?? music;
    frame ??= {
      points: NO_POINTS,
      graphPoints: NO_POINTS,
      waveform: new Array<number>(WAVEFORM_POINT_COUNT).fill(0),
      audioMs: 0,
      channelPeaks: [],
      sampleRate: context.sampleRate,
      sound,
      readFine: () => {
        wants.fine = true;
        return raised(finePoints, shown?.finePoints);
      },
      readFigure: () => {
        wants.figure = true;
        return shown?.figure;
      },
    };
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
    // A louder moment raises the page's scale as well, at once.
    if (next.reference !== undefined) {
      trackReference.current = Math.max(
        trackReference.current ?? next.reference,
        next.reference,
      );
    }
  };

  worker.onmessage = ({ data }: MessageEvent<TFromListener>) => {
    if (data.kind === 'worker-uncaught') {
      hearing.heard(data.error);
    } else if (data.kind === 'axes') {
      axes = data.axes;
      points = pointsOn(axes.points);
      graphPoints = pointsOn(axes.graphPoints);
      finePoints = pointsOn(axes.finePoints);
    } else {
      latest = data.frame;
    }
  };
  tell(
    {
      kind: 'start',
      blocks: line.port2,
      sampleRate: context.sampleRate,
      channels: channelAnalysers.length > 1 ? 2 : 1,
    },
    [line.port2],
  );
  const untap = tapInto(context, source, line.port1);
  const close = () => {
    worker.terminate();
    untap();
    if (hopsInput) {
      disconnectReader(source, hopsInput);
    }
  };
  worker.onerror = (event) => {
    close();
    onFailed(hearing.failed(event));
  };
  return {
    read: () => {
      ask();
      if (axes && latest && latest !== shown) {
        show(latest);
      }
      return frame;
    },
    close,
  };
};

/**
 * The drawings' frames of a live capture. Should the worker break, the page
 * reads the sound itself, as it did before there was one.
 */
export const captureFrames = (
  context: AudioContext,
  source: AudioNode,
  options: TLiveFrameReading,
): ICapturedFrames => {
  const onPage = (): ICapturedFrames => ({
    read: connectLiveFrameReader(context, source, options).read,
    close: () => undefined,
  });
  if (
    typeof Worker === 'undefined' ||
    typeof AudioWorkletNode === 'undefined'
  ) {
    return onPage();
  }
  let isClosed = false;
  let frames = listenInWorker(context, source, options, (reason) => {
    reportError(
      'The sound listener failed, and the window reads the live sound itself',
      reason,
    );
    if (!isClosed) {
      frames = onPage();
    }
  });
  return {
    read: () => frames.read(),
    close: () => {
      isClosed = true;
      frames.close();
    },
  };
};
