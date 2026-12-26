/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISpectrumEnergy } from 'common/spectrumEnergy';
import type { IWorkerUncaught } from '../workerErrors';

/** What the page and the listening worker say to each other. */

/** What is worked out only for a drawing that uses it. */
export const LISTENED_PARTS = ['music', 'fine', 'figure'] as const;
export type TListenedParts = Record<(typeof LISTENED_PARTS)[number], boolean>;

export type TToListener =
  | {
      kind: 'start';
      /** The capture's blocks, straight from the audio thread. */
      blocks: MessagePort;
      sampleRate: number;
      /** How many channels the capture carries, and a meter draws. */
      channels: 1 | 2;
    }
  /**
   * Somebody is drawing. Said again as long as somebody is, a few times a
   * second (`capturedFrames.ts`): what nobody has asked for lately is not
   * worked out.
   */
  | { kind: 'ask'; parts: TListenedParts }
  /**
   * A drawing's own thread hears every moment told from here on, by `port`,
   * without the page in between (`soundLine.ts`).
   */
  | { kind: 'join'; id: number; port: MessagePort }
  | { kind: 'leave'; id: number };

/** The frequency of each point of a frame, said once: only heights travel. */
export interface IListenedAxes {
  points: number[];
  graphPoints: number[];
  finePoints: number[];
}

/** A moment of the sound, as a drawing's frame is made of it (`ILiveFrame`). */
export interface IListenedFrame {
  audioMs: number;
  /** The shared points' zero (`trackReference`), once anything was heard. */
  reference: number | undefined;
  /** Each point's height; none at all in silence. */
  points: Float32Array | undefined;
  graphPoints: Float32Array | undefined;
  finePoints: Float32Array | undefined;
  waveform: Float32Array;
  channelPeaks: number[];
  channelAverages: number[];
  channelSamples: Float32Array[];
  stereo: [number, number] | undefined;
  music: ISpectrumEnergy | undefined;
  /** The title bar's figures' bands (`waveFigureSpectrum.ts`). */
  figure: Float32Array | undefined;
}

/** What a drawing that has joined is told, on the port of its own. */
export type TToJoined =
  | { kind: 'axes'; axes: IListenedAxes; sampleRate: number }
  | { kind: 'frame'; frame: IListenedFrame };

export type TFromListener =
  | { kind: 'axes'; axes: IListenedAxes }
  | { kind: 'frame'; frame: IListenedFrame }
  | IWorkerUncaught;
