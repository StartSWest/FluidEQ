/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILiveFrame } from 'renderer/graph/liveFrameReader';
import { createFigureReader, SONG_LENGTH } from 'renderer/waveFigureReading';
import { FIGURE_BANDS } from 'renderer/waveFigureSpectrum';

const RATE = 48_000;
const WINDOW = 2048;
const STEP_MS = 1000 / 60;

type TSound = (seconds: number) => number;
const tone =
  (hz: number, loud = 0.5): TSound =>
  (seconds) =>
    loud * Math.sin(2 * Math.PI * hz * seconds);
const silence: TSound = () => 0;

/** Plays `left` and `right` to a reader as the capture hands sound over. */
const listen = () => {
  const { reading, advance } = createFigureReader();
  const samples = [new Float32Array(WINDOW), new Float32Array(WINDOW)];
  let at = 1;
  const show = (sounds: readonly [TSound, TSound], moves: boolean) => {
    if (moves) {
      at += STEP_MS / 1000;
    }
    const end = Math.round(at * RATE);
    sounds.forEach((sound, channel) => {
      for (let index = 0; index < WINDOW; index += 1) {
        samples[channel][index] = sound((end - WINDOW + index) / RATE);
      }
    });
    const frame: ILiveFrame = {
      points: [],
      graphPoints: [],
      waveform: [],
      audioMs: at * 1000,
      channelPeaks: samples.map((channel) =>
        channel.reduce((top, value) => Math.max(top, Math.abs(value)), 0),
      ),
      channelSamples: samples,
      sampleRate: RATE,
    };
    advance({ frame, points: [], waveform: [], deltaMs: STEP_MS });
  };
  return {
    reading,
    play: (left: TSound, seconds: number, right: TSound = left) => {
      for (let frame = 0; frame < seconds * 60; frame += 1) {
        show([left, right], true);
      }
    },
    /** A frame drawn before any new sound has arrived. */
    repeat: (left: TSound) => show([left, left], false),
  };
};

const bandOf = (hz: number) =>
  Math.round((Math.log(hz / 30) / Math.log(17_000 / 30)) * (FIGURE_BANDS - 1));
const loudestBand = (values: Float32Array) =>
  values.indexOf(Math.max(...values));

describe("what the title bar's figures read", () => {
  it.each([50, 1000, 8000])('a %i Hz tone stands at its own place', (hz) => {
    const { reading, play } = listen();
    play(tone(hz), 1);
    expect(Math.abs(loudestBand(reading.level) - bandOf(hz))).toBeLessThan(4);
    expect(Math.max(...reading.level)).toBeGreaterThan(0.9);
    expect(Math.max(...reading.softLevel)).toBeGreaterThan(0.75);
    expect(reading.level[bandOf(hz < 500 ? 4000 : 100)]).toBeLessThan(0.05);
  });

  it('two tones stand as far apart as they are in decibels', () => {
    const { reading, play } = listen();
    // 3 dB an octave is given back to the treble: two octaves up, 6 dB.
    play((s) => tone(500, 0.4)(s) + tone(2000, 0.04)(s), 1);
    const fall = reading.level[bandOf(500)] - reading.level[bandOf(2000)];
    expect(fall * (46 / 0.96)).toBeGreaterThan(12);
    expect(fall * (46 / 0.96)).toBeLessThan(16);
  });

  it('a low volume fills the pane as a loud one does', () => {
    const loud = listen();
    const low = listen();
    loud.play(tone(1000, 0.9), 1);
    low.play(tone(1000, 0.01), 1);
    expect(low.reading.level[bandOf(1000)]).toBeCloseTo(
      loud.reading.level[bandOf(1000)],
      1,
    );
    expect(Math.max(...low.reading.trace)).toBeGreaterThan(0.9);
  });

  it('two channels against each other do not cancel', () => {
    const { reading, play } = listen();
    play(tone(1000), 1, (s) => -tone(1000)(s));
    expect(reading.level[bandOf(1000)]).toBeGreaterThan(0.85);
    expect(Math.max(...reading.trace)).toBeGreaterThan(0.9);
  });

  it('a hit is there at once; its peak stays, then falls', () => {
    const { reading, play } = listen();
    play(tone(1000), 0.1);
    const band = bandOf(1000);
    const top = reading.peak[band];
    expect(reading.level[band]).toBeGreaterThan(0.7);
    play(silence, 0.3);
    expect(reading.level[band]).toBeLessThan(0.4);
    expect(reading.peak[band]).toBeCloseTo(top, 1);
    play(silence, 2);
    expect(reading.peak[band]).toBeLessThan(0.01);
  });

  it('the song goes by in its bass, its body and its top', () => {
    const heard = [60, 800, 9000].map((hz) => {
      const { reading, play } = listen();
      play(tone(hz), 1);
      const at = (reading.songHead - 5 + SONG_LENGTH) % SONG_LENGTH;
      return [reading.bass[at], reading.body[at], reading.top[at]];
    });
    heard.forEach((parts, own) =>
      expect(parts.indexOf(Math.max(...parts))).toBe(own),
    );
  });

  it('ninety slices of the song pass in a second, and none twice', () => {
    const { reading, play, repeat } = listen();
    play(tone(100), 1);
    const from = reading.songHead;
    play(tone(100), 1);
    expect(reading.songHead - from).toBeGreaterThanOrEqual(89);
    expect(reading.songHead - from).toBeLessThanOrEqual(91);
    const now = reading.songHead;
    repeat(tone(100));
    repeat(tone(100));
    expect(reading.songHead).toBe(now);
  });

  it('silence is nothing, and says how long it has lasted', () => {
    const { reading, play } = listen();
    play(tone(1000), 1);
    expect(reading.quiet).toBe(0);
    play(silence, 3);
    expect(reading.quiet).toBeGreaterThan(2.8);
    expect(Math.max(...reading.level)).toBeLessThan(0.01);
    expect(reading.trace.every((value) => value === 0)).toBe(true);
  });

  it("another PC's published spectrum is drawn where it stands", () => {
    const { reading, advance } = createFigureReader();
    const points = Array.from({ length: 200 }, (_, at) => {
      const x = 20 * 1000 ** (at / 199);
      return { x, y: Math.abs(Math.log2(x / 1000)) < 0.1 ? 20 : -20 };
    });
    for (let frame = 0; frame < 60; frame += 1) {
      advance({
        frame: undefined,
        points,
        waveform: [0.2, 0.5, 0.1],
        deltaMs: STEP_MS,
      });
    }
    expect(Math.abs(loudestBand(reading.level) - bandOf(1000))).toBeLessThan(5);
    expect(reading.bass[reading.songHead]).toBeCloseTo(0.5);
    // The middle of the trace is as tall as the loudest part, the rest less.
    const third = reading.trace.slice(140, 280);
    expect(Math.max(...third)).toBeGreaterThan(0.95);
    expect(Math.max(...reading.trace.slice(0, 140))).toBeLessThan(0.45);
  });
});
