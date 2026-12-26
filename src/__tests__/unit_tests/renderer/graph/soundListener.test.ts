/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { deserialize, serialize } from 'v8';
import {
  createFineBand,
  FINE_POINTS,
} from '../../../../renderer/graph/fineBand';
import {
  createSampleAnalyser,
  createSampleRing,
} from '../../../../renderer/graph/listening/sampleAnalyser';
import type { IListenedFrame } from '../../../../renderer/graph/listening/listeningMessages';
import { createSoundListener } from '../../../../renderer/graph/listening/soundListener';
import {
  layGraphBand,
  lowBandFftSize,
} from '../../../../renderer/graph/liveGraphBand';
import { FFT_SIZE } from '../../../../renderer/graph/liveSpectrumFrames';

const RATE = 48_000;
const BLOCK = 384;
const context = { sampleRate: RATE, currentTime: 0 };

const tone = (hz: number, amplitude: number, from: number, frames: number) =>
  Float32Array.from(
    { length: frames },
    (_value, n) => amplitude * Math.sin((2 * Math.PI * hz * (from + n)) / RATE),
  );

/** `blocks` of a tone, the right channel at `right` of the left. */
const play = (
  listener: ReturnType<typeof createSoundListener>,
  { hz = 1_000, amplitude = 0.5, right = 1, blocks = 60, from = 0 } = {},
) => {
  for (let block = 0; block < blocks; block += 1) {
    const left = tone(hz, amplitude, (from + block) * BLOCK, BLOCK);
    const pcm = new Float32Array(BLOCK * 2);
    left.forEach((sample, n) => {
      pcm[n * 2] = sample;
      pcm[n * 2 + 1] = sample * right;
    });
    listener.hear({ channels: 2, frames: BLOCK, pcm });
  }
};

const ASKED = { music: true, fine: true, figure: true };

describe('the samples an analyser reads', () => {
  it('are the newest, oldest first, across the end of the ring', () => {
    const ring = createSampleRing(8);
    ring.push(Float32Array.from([1, 9, 2, 9, 3, 9]), 0, 2, 3);
    ring.push(Float32Array.from([4, 5, 6, 7, 8, 9, 10]), 0, 1, 7);
    const read = new Float32Array(6);
    ring.read(read);
    expect([...read]).toEqual([5, 6, 7, 8, 9, 10]);
    expect(ring.heard()).toBe(10);
  });

  it('are silence before any have come', () => {
    const read = new Float32Array(4).fill(1);
    createSampleRing(8).read(read);
    expect([...read]).toEqual([0, 0, 0, 0]);
  });
});

describe('an analyser over samples', () => {
  const heard = (amplitude: number) => {
    const ring = createSampleRing(FFT_SIZE);
    // A tone in the middle of bin 40.
    ring.push(
      tone((40 * RATE) / FFT_SIZE, amplitude, 0, FFT_SIZE),
      0,
      1,
      FFT_SIZE,
    );
    return ring;
  };

  it('reads a full tone as Web Audio does, 7.5 dB down: the window and half', () => {
    const bins = new Float32Array(FFT_SIZE / 2);
    createSampleAnalyser(heard(1), FFT_SIZE, context).getFloatFrequencyData(
      bins,
    );
    expect(bins[40]).toBeCloseTo(20 * Math.log10(0.42 / 2), 3);
    expect(bins[200]).toBeLessThan(-120);
  });

  it('averages with the read before, and not twice over the same sound', () => {
    const ring = heard(1);
    const analyser = createSampleAnalyser(ring, FFT_SIZE, context, 0.5);
    const bins = new Float32Array(FFT_SIZE / 2);
    const whole = 20 * Math.log10(0.42 / 2);
    analyser.getFloatFrequencyData(bins);
    expect(bins[40]).toBeCloseTo(whole + 20 * Math.log10(0.5), 3);
    analyser.getFloatFrequencyData(bins);
    expect(bins[40]).toBeCloseTo(whole + 20 * Math.log10(0.5), 3);
    // The same tone again: three quarters of the way up.
    ring.push(tone((40 * RATE) / FFT_SIZE, 1, 0, FFT_SIZE), 0, 1, FFT_SIZE);
    analyser.getFloatFrequencyData(bins);
    expect(bins[40]).toBeCloseTo(whole + 20 * Math.log10(0.75), 3);
  });
});

describe('the sound read away from the page', () => {
  it('hands over a moment that travels, with a height for every point', () => {
    const listener = createSoundListener(RATE, 2);
    play(listener);
    listener.frame(ASKED);
    // The music is heard from the first asking on.
    play(listener, { from: 60 });
    // Copied as a message between two threads is.
    const frame: IListenedFrame = deserialize(serialize(listener.frame(ASKED)));
    expect(frame.points).toHaveLength(listener.axes.points.length);
    expect(frame.graphPoints).toHaveLength(listener.axes.graphPoints.length);
    expect(frame.finePoints).toHaveLength(FINE_POINTS);
    expect(frame.channelPeaks).toHaveLength(2);
    expect(frame.channelPeaks[0]).toBeCloseTo(0.5, 2);
    expect(frame.audioMs).toBeCloseTo((120 * BLOCK * 1_000) / RATE, 6);
    expect(frame.music?.level).toBeGreaterThan(0);
  });

  it('stands its loudest point where the tone is', () => {
    const listener = createSoundListener(RATE, 2);
    play(listener, { hz: 1_000 });
    const { graphPoints } = listener.frame(ASKED);
    const loudest = graphPoints?.indexOf(Math.max(...graphPoints)) ?? -1;
    const at = listener.axes.graphPoints[loudest];
    expect(Math.abs(Math.log2(at / 1_000))).toBeLessThan(1 / 12);
  });

  it('measures the music and the fine points only for who asks', () => {
    const listener = createSoundListener(RATE, 2);
    play(listener);
    const frame = listener.frame({
      music: false,
      fine: false,
      figure: false,
    });
    expect(frame.music).toBeUndefined();
    expect(frame.finePoints).toBeUndefined();
    expect(frame.figure).toBeUndefined();
    expect(frame.graphPoints).toBeDefined();
  });

  it('has no points in silence, and a level waveform', () => {
    const listener = createSoundListener(RATE, 2);
    play(listener);
    play(listener, { amplitude: 0, blocks: 60, from: 60 });
    const frame = listener.frame(ASKED);
    expect(frame.points).toBeUndefined();
    expect(frame.graphPoints).toBeUndefined();
    expect(frame.finePoints).toBeUndefined();
    expect(Math.max(...frame.waveform)).toBe(0);
  });

  it('lets its scale fall as the page does, a decibel a second', () => {
    const listener = createSoundListener(RATE, 2);
    play(listener, { amplitude: 0.5 });
    const loud = listener.frame(ASKED).reference ?? 0;
    // A second of the same tone, twenty decibels under.
    play(listener, { amplitude: 0.05, blocks: 125, from: 60 });
    expect(listener.frame(ASKED).reference).toBeCloseTo(loud - 1, 1);
  });

  it('tells the two sides apart, and one channel as both', () => {
    const stereo = createSoundListener(RATE, 2);
    play(stereo, { right: 0.25 });
    const [left, right] = stereo.frame(ASKED).channelPeaks;
    expect(right / left).toBeCloseTo(0.25, 3);

    const mono = createSoundListener(RATE, 1);
    mono.hear({
      channels: 1,
      frames: FFT_SIZE,
      pcm: tone(1_000, 0.5, 0, FFT_SIZE),
    });
    const frame = mono.frame(ASKED);
    expect(frame.channelPeaks).toHaveLength(1);
    expect(frame.stereo).toBeUndefined();
    expect(frame.graphPoints).toBeDefined();
  });

  it('names the fine points by the frequencies the fine band reads', () => {
    const band = layGraphBand(
      createSampleAnalyser(
        createSampleRing(lowBandFftSize(RATE)),
        lowBandFftSize(RATE),
        context,
      ),
      RATE,
      FFT_SIZE,
    );
    expect(createSoundListener(RATE, 2).axes.finePoints).toEqual(
      createFineBand(band).axis,
    );
  });
});
