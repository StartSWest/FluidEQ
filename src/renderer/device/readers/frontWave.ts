/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILiveFrame } from '../../graph/liveFrameReader';
import {
  SONG_LENGTH,
  SONG_PER_SECOND,
  createFigureReader,
  type IFigureReading,
} from '../../waveFigureReading';
import type { TDeviceReader } from '../deviceDesk';
import {
  createFrameClock,
  createFrontLevels,
  type IFrontSound,
} from './frontLevels';

/**
 * The title bar's wave for a device: the bands, the song's last seconds and
 * the two channels' own trace, read as the bar's worn figures read them
 * (`waveFigureReading.ts`), so a device moves with the music as they do. A
 * theme draws from one or two of these; none of them costs enough beside the
 * spectrum to be asked for apart.
 */

/** The song shown: seconds of it, and in how many points. */
const SONG_SECONDS = 4.2;
const SONG_POINTS = 150;
const SONG_STEP = (SONG_SECONDS * SONG_PER_SECOND) / SONG_POINTS;

/** One trace: its points for each channel, and how long a moment it shows. */
const SCOPE = { points: 260, seconds: 0.026 };
const TRACE = { points: 96, seconds: 0.009 };
/** Of the samples there are, the most a trace shows: the rest is searched. */
const SHOWN_SHARE = 0.6;
/** How the low part of the sound is heard, which the trace is held on. */
const LOW_SHARE = 0.03;
/** Under this there is only the floor's noise, and the trace lies flat. */
const TRACE_FLOOR = 0.0004;
/** The loudest a trace reaches of its room, and how slowly that is let go. */
const TRACE_FULL = 0.92;
const TRACE_RELEASE_S = 0.35;

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/** Where the low part of both channels climbs steepest through nothing. */
const findStart = (
  left: Float32Array,
  right: Float32Array,
  last: number,
): number => {
  let low = (left[0] + right[0]) / 2;
  let start = last;
  let steepest = 0;
  for (let at = 1; at < last; at += 1) {
    const before = low;
    low += ((left[at] + right[at]) / 2 - low) * LOW_SHARE;
    if (before <= 0 && low > 0 && low - before > steepest) {
      steepest = low - before;
      start = at;
    }
  }
  return start;
};

/**
 * A moment of the two channels, -1 to 1, the left one's points and then the
 * right one's. Held where the low part of the sound climbs through zero, so
 * a steady note stands still, and each point the mean of its share of the
 * samples, so none is a lone sample that jumps with the next frame.
 */
const createTrace = ({ points, seconds }: typeof SCOPE) => {
  let highest = TRACE_FLOOR;
  return (
    frame: ILiveFrame | undefined,
    waveform: readonly number[],
    elapsedMs: number,
  ): Float32Array => {
    const drawn = new Float32Array(points * 2);
    const [left, right = left] = frame?.channelSamples ?? [];
    if (frame?.sampleRate && left && left.length > points) {
      const span = Math.min(
        Math.floor(frame.sampleRate * seconds),
        Math.floor(left.length * SHOWN_SHARE),
      );
      const start = findStart(left, right, left.length - span);
      [left, right].forEach((samples, channel) => {
        for (let point = 0; point < points; point += 1) {
          const from = start + Math.floor((point * span) / points);
          const to = Math.max(
            from + 1,
            start + Math.floor(((point + 1) * span) / points),
          );
          let sum = 0;
          for (let at = from; at < to; at += 1) {
            sum += samples[at];
          }
          drawn[channel * points + point] = sum / (to - from);
        }
      });
    } else if (waveform.length > 0) {
      // Another PC's sound is known by its shape alone, the same for both.
      for (let point = 0; point < points; point += 1) {
        const value =
          waveform[Math.floor((point * waveform.length) / points)] ?? 0;
        drawn[point] = value;
        drawn[points + point] = value;
      }
    }
    const loudest = drawn.reduce(
      (top, value) => Math.max(top, Math.abs(value)),
      0,
    );
    const release = 1 - Math.exp(-elapsedMs / 1000 / TRACE_RELEASE_S);
    highest = Math.max(loudest, highest + (loudest - highest) * release);
    if (loudest < TRACE_FLOOR) {
      return drawn.fill(0);
    }
    return drawn.map((value) => (value / highest) * TRACE_FULL);
  };
};

/**
 * The song's last seconds, 0 to 1, the oldest first: how hard it beat, by its
 * bass and its body. Read between its slices, so that it glides across the
 * drawing and does not step.
 */
const readSong = ({
  bass,
  body,
  songHead,
  songSlide,
  songScale,
}: IFigureReading): Float32Array => {
  const loudAt = (age: number) => {
    const at = (songHead - age + SONG_LENGTH * 2) % SONG_LENGTH;
    return Math.max(bass[at], body[at]);
  };
  const between = (age: number) => {
    const held = Math.max(0, age);
    const whole = Math.floor(held);
    const share = held - whole;
    return loudAt(whole) * (1 - share) + loudAt(whole + 1) * share;
  };
  return Float32Array.from({ length: SONG_POINTS }, (_, point) => {
    const age = (SONG_POINTS - 1 - point) * SONG_STEP - songSlide;
    const loud =
      (between(age - SONG_STEP / 3) +
        between(age) +
        between(age + SONG_STEP / 3)) /
      3;
    return clamp01(loud / songScale) ** 0.9;
  });
};

const startFrontWaveReader = (sound: IFrontSound): TDeviceReader => {
  const since = createFrameClock();
  const levels = createFrontLevels();
  const figure = createFigureReader();
  const scope = createTrace(SCOPE);
  const trace = createTrace(TRACE);
  return (now) => {
    const elapsedMs = since(now);
    const frame = sound.frame();
    const published = sound.published();
    const { points, waveform } = published;
    figure.advance({ frame, points, waveform, deltaMs: elapsedMs });
    const { level, top } = levels(now, elapsedMs, frame, published);
    return {
      level,
      top,
      // A copy: it crosses to a worker, which must not take the bands with it.
      bands: figure.reading.softLevel.slice(),
      song: readSong(figure.reading),
      scope: scope(frame, waveform, elapsedMs),
      trace: trace(frame, waveform, elapsedMs),
    };
  };
};

export default startFrontWaveReader;
