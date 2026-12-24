/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type IAxisCell, readAbsoluteLevels } from '../utils/axisCells';
import type { IChartPointData } from './ChartController';
import {
  FFT_SIZE,
  NO_POINTS,
  SPECTRUM_SMOOTHING,
  TRACK_REFERENCE_RELEASE_DB,
  UPDATE_INTERVAL_MS,
  createFrameBuffers,
  getPeakLevel,
  writeChannelWaveformPoints,
  writeFrequencyPoints,
} from './liveSpectrumFrames';
import {
  type ILiveGraphBand,
  createLiveGraphBand,
  followGraphReference,
  readGraphLevels,
  writeGraphPoints,
} from './liveGraphBand';
import { createFineBand, type IFineBand } from './fineBand';
import {
  type ILiveSound,
  connectSoundAnalysers,
  createLiveSound,
} from './liveSound';
import { animationFrameStamp, sharesFrameRead } from './frameStamp';
import type { ISoundAnalyser } from './listening/sampleAnalyser';
import { readAverageAmplitude, readPeakAmplitude } from './outputLevel';
import { readStereoImage } from './stereoImage';

/**
 * The live spectrum and waveform as they are at the moment a frame is drawn.
 *
 * WHY A DRAWING DOES NOT TAKE THE PUMP'S FRAME. The capture itself is not
 * late: measured on the FluidEQ Engine against a WASAPI loopback of the same
 * endpoint, the analyser holds each sample within -2 to +9 ms of the time
 * Windows stamps it for the device (median +2.6 ms), and that loopback is
 * taken after the engine, so its own latency needs no correcting either. The
 * delay was added afterwards. The pump reads every 33 ms on a timer the
 * display knows nothing about, so the picture a scene drew was 16 ms old at
 * the median and up to 98 ms old when the renderer was busy — measured in the
 * running window — before any easing had its turn.
 *
 * Reading when a drawing asks removes that wait. For the live capture the
 * asking is done ahead of it, every 8 ms of sound, in a thread that has
 * nothing else to do (`listening/capturedFrames.ts`); the demo song and the
 * stills are read here, inside their own frames. The pump keeps its own analyser and its own cadence for everything that is not
 * a drawing: Smart EQ's evidence, the clip warning, the React frame.
 *
 * WHY ITS OWN ANALYSER. `AnalyserNode` averages each transform with the one
 * before it, per read. A second reader on the pump's node would change the
 * averaging under Smart EQ's measurement, so the drawing reads a twin fed
 * from the same source.
 */
export interface ILiveFrame {
  points: IChartPointData[];
  /**
   * The same moment across a graph's whole width, its bottom octaves read
   * over a longer window (`liveGraphBand.ts`). What the graphs draw; `points`
   * stays the 20 Hz to 20 kHz everything else is tuned to.
   */
  graphPoints: IChartPointData[];
  /**
   * This frame's graph read finer (`fineBand.ts`), from the transforms it was
   * read from: worked out when it is asked for, and once however many ask.
   */
  readFine?: () => readonly IChartPointData[];
  /**
   * The bands of the title bar's figures (`waveFigureSpectrum.ts`), where the
   * thread that reads the capture has measured them for this frame. Whoever
   * finds none measures its own.
   */
  readFigure?: () => Float32Array | undefined;
  waveform: number[];
  /**
   * When this block was read, on the capture's audio clock. How long the
   * output has been silent is measured on it (`waveformGate.ts`): it advances
   * only as audio is rendered, so a drawing that reads faster than that sees
   * the same block, and one that stalls sees the time that really passed.
   */
  audioMs: number;
  /**
   * Each real channel's loudest sample in the window, as a linear amplitude:
   * what the output meter needs, and what the pump's meter reading was
   * taken from 33 ms earlier.
   */
  channelPeaks: number[];
  /** Their root mean square, over the same samples. */
  channelAverages?: number[];
  /**
   * Each real channel's newest samples, the window `channelPeaks` was read
   * from, ending at `audioMs`. Overwritten by the next read: the recorder
   * meter takes the part that is new (`waveformSampleCursor.ts`) at once.
   */
  channelSamples?: readonly Float32Array[];
  /** The capture's sample rate, for counting those samples against time. */
  sampleRate?: number;
  /**
   * Where the music stands between the speakers (`stereoImage.ts`): balance
   * -1..1 and width 0..1. Undefined unless the capture has two channels.
   */
  stereo?: [number, number];
  /**
   * The capture's sound, read every ten milliseconds, and the music heard in
   * it once for every drawing in the window (`liveSound.ts`).
   */
  sound?: ILiveSound;
}

export interface ILiveFrameReader {
  /**
   * The newest frame. Callers between two blocks of audio share one, and so
   * do the drawings of one screen frame (`frameStamp.ts`); it is overwritten
   * by the next read: read it, do not keep it.
   */
  read(): ILiveFrame;
}

export interface ILiveFrameReaderOptions {
  /** The drawing's own analyser, `FFT_SIZE` wide, on the capture's source. */
  analyser: ISoundAnalyser;
  /** The discrete channel analysers the waveform is taken from. */
  channelAnalysers: readonly ISoundAnalyser[];
  axis: number[];
  cells: IAxisCell[];
  /** The graphs' own band, with its own long-window analyser. */
  graph: ILiveGraphBand<ISoundAnalyser>;
  /**
   * The pump's track reference, shared. A louder frame seen here first raises
   * it, exactly as the pump would. A background reader lets it fall while
   * the hidden-window pump is asleep.
   */
  trackReference: { current: number | undefined };
  /**
   * How much audio has been rendered, in milliseconds; the analyser's own
   * context clock by default.
   */
  audioTimeMs?: () => number;
  /** The hidden-window pump skips this work; a background drawing owns it. */
  releaseReference?: () => boolean;
  /** The capture's sound, handed on with every frame. */
  sound?: ILiveSound;
  /**
   * Which screen frame is being drawn, so its drawings share one read; the
   * page's own by default (`frameStamp.ts`).
   */
  frameStamp?: () => number | undefined;
}

/** What a reader is given besides the analysers it hangs off the source itself. */
export type TLiveFrameReading = Omit<
  ILiveFrameReaderOptions,
  'analyser' | 'graph' | 'sound'
>;

/**
 * The drawing's averaging, per `UPDATE_INTERVAL_MS`: the pump's, squared.
 *
 * The pump's 0.2 is a coefficient per 33 ms read, so a reader at display rate
 * rescales it by the audio that actually passed, or a 144 Hz screen would
 * average four times as hard as a 30 Hz one. Squared is half the time
 * constant, and that is measured, not chosen. Replaying a recorded track
 * through this pipeline, keeping the pump's constant flickered less than the
 * pump does today (1.30 dB of frame-to-frame curvature against 2.17 at 100 Hz)
 * but put the bass 10 to 15 ms behind where half of it does. Half flickers as
 * today does — 2.13 dB at 100 Hz, 3.95 against 3.61 at 60 Hz. None at all
 * flickered 75% more again at 100 Hz, which is a look nobody asked for.
 */
const DRAW_SMOOTHING = SPECTRUM_SMOOTHING ** 2;

/** No screen frame to share a read within: every read is its own. */
const NO_FRAME_STAMP = (): undefined => undefined;

/**
 * Keyed to the AUDIO clock, not the display's.
 *
 * The analyser only has something new once another block of audio has been
 * rendered, so the context's clock is what says a read is worth doing, and
 * how much time the averaging should span. Keyed to the animation frame
 * instead, the Studio stage — drawn after the title-bar waveform and the
 * readouts in the same frame — was handed a read taken 6 ms earlier at the
 * median and 53 ms earlier in a slow frame, although fresher audio had
 * already arrived. And a wall-clock gap between two reads says nothing about
 * how much music lies between the two transforms.
 */
export const createLiveFrameReader = ({
  analyser,
  channelAnalysers,
  axis,
  cells,
  graph,
  trackReference,
  audioTimeMs = () => analyser.context.currentTime * 1000,
  releaseReference = () => false,
  sound,
  frameStamp = animationFrameStamp,
}: ILiveFrameReaderOptions): ILiveFrameReader => {
  const frequencyData = new Float32Array(analyser.frequencyBinCount);
  const levels = new Float64Array(axis.length);
  const buffers = createFrameBuffers();
  const graphBuffers = createFrameBuffers();
  const channelSamples = channelAnalysers.map(
    (channel) => new Float32Array(channel.fftSize),
  );
  const channelAverages = channelAnalysers.map(() => 0);
  const frame: ILiveFrame = {
    points: NO_POINTS,
    graphPoints: NO_POINTS,
    waveform: buffers.waveform[0],
    audioMs: 0,
    channelPeaks: channelAnalysers.map(() => 0),
    channelAverages,
    channelSamples,
    sampleRate: analyser.context.sampleRate,
    ...(channelAnalysers.length >= 2 ? { stereo: [0, 0] } : {}),
    ...(sound ? { sound } : {}),
  };
  let readAt: number | undefined;
  let readStamp: number | undefined;
  let fine: { band: IFineBand; points: IChartPointData[] } | undefined;
  let fineAt: number | undefined;
  frame.readFine = () => {
    if (frame.graphPoints.length === 0 || graph.reference === undefined) {
      return NO_POINTS;
    }
    if (!fine) {
      const band = createFineBand(graph);
      fine = { band, points: band.axis.map((x) => ({ x, y: 0 })) };
    }
    if (fineAt !== readAt) {
      fineAt = readAt;
      writeGraphPoints(
        fine.points,
        fine.band.axis,
        fine.band.read(graph.levels, graph.lowData),
        graph.reference,
      );
    }
    return fine.points;
  };

  return {
    read: () => {
      const at = audioTimeMs();
      // One read for every drawing of a screen frame (`frameStamp.ts`).
      const stamp = frameStamp();
      if (sharesFrameRead(at, readAt, stamp, readStamp)) {
        return frame;
      }
      const elapsedMs =
        readAt === undefined
          ? Number.POSITIVE_INFINITY
          : Math.max(0, at - readAt);
      readAt = at;
      readStamp = stamp;
      frame.audioMs = at;

      analyser.smoothingTimeConstant =
        DRAW_SMOOTHING ** (elapsedMs / UPDATE_INTERVAL_MS);
      analyser.getFloatFrequencyData(frequencyData);
      readAbsoluteLevels(frequencyData, cells, levels);

      channelAnalysers.forEach((channel, index) => {
        channel.getFloatTimeDomainData(channelSamples[index]);
        frame.channelPeaks[index] = readPeakAmplitude(channelSamples[index]);
        channelAverages[index] = readAverageAmplitude(channelSamples[index]);
      });
      if (frame.stereo) {
        readStereoImage(channelSamples[0], channelSamples[1], frame.stereo);
      }
      frame.waveform = writeChannelWaveformPoints(
        buffers.waveform[0],
        channelSamples,
      );

      // Silence is no points, as it is from the pump, so a drawing reads the
      // same "nothing is playing" from either.
      const peak = getPeakLevel(frequencyData);
      if (peak === undefined) {
        frame.points = NO_POINTS;
        frame.graphPoints = NO_POINTS;
        return frame;
      }
      trackReference.current =
        trackReference.current === undefined
          ? peak
          : Math.max(
              trackReference.current -
                (releaseReference() && Number.isFinite(elapsedMs)
                  ? (elapsedMs / UPDATE_INTERVAL_MS) *
                    TRACK_REFERENCE_RELEASE_DB
                  : 0),
              peak,
            );
      frame.points = writeFrequencyPoints(
        buffers.points[0],
        axis,
        levels,
        trackReference.current,
      );
      // The graphs' own scale: slices of an octave read higher than single
      // bins wherever the sound is dense, so they are measured against the
      // loudest slice rather than the loudest bin (`liveGraphBand.ts`).
      const graphLevels = readGraphLevels(graph, frequencyData);
      const graphReference = followGraphReference(graph, elapsedMs);
      frame.graphPoints =
        graphReference === undefined
          ? NO_POINTS
          : writeGraphPoints(
              graphBuffers.points[0],
              graph.axis,
              graphLevels,
              graphReference,
            );
      return frame;
    },
  };
};

/**
 * A drawing's reader on `source`, with every analyser it reads hung off it:
 * the fast spectrum, the graphs' long window and the sound's two channels.
 * The capture builds its reader here, and so does the demo song
 * (`publishDemoAudio.ts`), so a scene hears the demo exactly as it would hear
 * the same song playing: one scale that follows the music down slowly rather
 * than one per frame, the long window under the bass, and the sound that
 * kicks, tempo and rhythm are heard in.
 */
export const connectLiveFrameReader = (
  context: BaseAudioContext,
  source: AudioNode,
  options: TLiveFrameReading,
): ILiveFrameReader => {
  // Only music played in real time is drawn frame by frame. A song rendered
  // faster than it plays (`sceneFlashMusic.ts`, `lookStillSong.ts`) is
  // stopped and read at each moment in turn, with no screen frame between
  // two of them: every one of those reads is its own.
  const frameStamp =
    options.frameStamp ??
    (typeof OfflineAudioContext !== 'undefined' &&
    context instanceof OfflineAudioContext
      ? NO_FRAME_STAMP
      : animationFrameStamp);
  return createLiveFrameReader({
    ...options,
    frameStamp,
    analyser: connectDrawAnalyser(context, source),
    graph: createLiveGraphBand(context, source, FFT_SIZE),
    sound: createLiveSound(
      connectSoundAnalysers(context, source),
      undefined,
      frameStamp,
    ),
  });
};

/**
 * Takes one reader's edge off the capture's source, and only that one: the
 * source feeds the graph and the meters too. A capture that stopped first has
 * already disconnected its source from everything, and a second disconnect
 * answers InvalidAccessError: the work is done. Thrown from an unmount, that
 * error took the whole window down (the DSP page's curve, 2026-12-16: three
 * reloads, then "recovery budget exhausted").
 */
export const disconnectReader = (
  source: AudioNode,
  reader: AudioNode,
): void => {
  try {
    source.disconnect(reader);
  } catch (error) {
    if (!(
      error instanceof DOMException && error.name === 'InvalidAccessError'
    )) {
      throw error;
    }
  }
};

/** Build the drawing's analyser beside the pump's, on the same source. */
export const connectDrawAnalyser = (
  context: BaseAudioContext,
  source: AudioNode,
): AnalyserNode => {
  const analyser = context.createAnalyser();
  analyser.fftSize = FFT_SIZE;
  analyser.minDecibels = -100;
  analyser.maxDecibels = 0;
  source.connect(analyser);
  return analyser;
};
