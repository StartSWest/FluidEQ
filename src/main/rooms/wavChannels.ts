/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Every channel of a WAV somebody downloaded, read by the same checked reader
 * the Convolution import uses. The channel count and the length are bounded
 * here before anything is allocated for them.
 */

import {
  ROOM_RECORDING_MAX_RATE,
  ROOM_RECORDING_MAX_SECONDS,
  ROOM_RECORDING_MIN_RATE,
} from '../../common/dsp/roomRecording';
import { parseWavLayout, readSample } from '../convolutionAnalysis';
import { Refusal } from '../refusal';

export interface IWavChannels {
  sampleRate: number;
  channels: Float32Array[];
}

/** Seven speakers and a subwoofer, two ears each: nothing real has more. */
const MAX_ROOM_CHANNELS = 16;

export const readWavChannels = (buffer: Buffer): IWavChannels => {
  const wav = parseWavLayout(buffer, MAX_ROOM_CHANNELS);
  const { sampleRate, blockAlign, bitsPerSample, audioFormat } = wav;
  if (
    sampleRate < ROOM_RECORDING_MIN_RATE ||
    sampleRate > ROOM_RECORDING_MAX_RATE
  ) {
    throw new Refusal('files.wav.sampleFormat');
  }
  const frames = Math.floor(wav.dataSize / blockAlign);
  if (frames === 0) {
    throw new Refusal('files.wav.noSamples');
  }
  if (frames > sampleRate * ROOM_RECORDING_MAX_SECONDS) {
    throw new Refusal('files.wav.tooLarge');
  }
  const channels = Array.from({ length: wav.channels }, (_, channel) => {
    const samples = new Float32Array(frames);
    const first = wav.dataOffset + (channel * bitsPerSample) / 8;
    for (let frame = 0; frame < frames; frame += 1) {
      samples[frame] = readSample(
        buffer,
        first + frame * blockAlign,
        audioFormat,
        bitsPerSample,
      );
    }
    return samples;
  });
  if (!channels.every((channel) => channel.every(Number.isFinite))) {
    throw new Refusal('files.wav.badSamples');
  }
  return { sampleRate, channels };
};
