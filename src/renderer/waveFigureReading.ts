/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import fftInPlace from 'common/dsp/fft';
import type { IChartPointData } from './graph/ChartController';
import type { ILiveFrame } from './graph/liveFrameReader';
import { createSampleCursor, type ISampleSpan } from './waveformSampleCursor';

/**
 * What the title bar's figures (`waveFigure.ts`) are drawn from: the capture's
 * own samples, read once a frame into a spectrum, a trace and the song's last
 * seconds. Levels are measured down from the music's own loudest band, so a
 * quiet volume fills the pane as a loud one does, and every height is a real
 * number of decibels under it.
 *
 * The bands run where music is, 30 Hz to 17 kHz. The older forms' first sixth
 * is under 20 Hz and stood dead with everything playing.
 */
export const FIGURE_BANDS = 160;
const LOW_HZ = 30;
const HIGH_HZ = 17_000;
/** What the pane's height is worth. */
const RANGE_DB = 46;
/** The loudest band stands just under the top. */
const FULL = 0.96;
/** Music falls about this much an octave; without it the treble lies flat. */
const TILT_DB_PER_OCTAVE = 3;
/** The loudest band is forgotten this slowly, in decibels a second. */
const REFERENCE_FALL_DB = 3;
/** Quieter than this there is no music. */
const SILENT_DB = -88;
const ATTACK_S = 0.014;
const RELEASE_S = 0.14;
/** A peak stands this long, then falls faster and faster. */
const HOLD_S = 0.45;
const GRAVITY = 1.5;

export const TRACE_LENGTH = 420;
const TRACE_S = 0.034;
/** Under this the trace is a flat line. */
const TRACE_FLOOR = 0.0004;
/** The waves drawn where only the loudness is known (another PC's sound). */
const CARRIED_WAVES = 11;
/** Half the width of the trace's smoothing, in pairs of samples. */
const TRACE_SOFT = 9;

/**
 * The newest samples a spectrum is taken over, in seconds, rounded up to a
 * power of two: 4096 at 48 kHz. The capture hands over 2048, whose 23 Hz bins
 * drew the whole bass as one flat step, so the reading keeps its own.
 */
const WINDOW_S = 0.06;

/** Slices of the song kept, and how many go by a second. */
export const SONG_LENGTH = 2048;
export const SONG_PER_SECOND = 90;
export const HEAT_LENGTH = 512;
export const HEAT_PER_SECOND = 45;

const BAND_HZ = Float64Array.from(
  { length: FIGURE_BANDS },
  (_, band) => LOW_HZ * (HIGH_HZ / LOW_HZ) ** (band / (FIGURE_BANDS - 1)),
);
const HALF_BAND = (HIGH_HZ / LOW_HZ) ** (0.5 / (FIGURE_BANDS - 1));

export interface IFigureReading {
  /** Each band now, 0..1, and where its last peak stands. */
  level: Float32Array;
  peak: Float32Array;
  /** The same two with their corners rounded, for a drawn curve. */
  softLevel: Float32Array;
  softPeak: Float32Array;
  /** One channel's trace, -1..1, starting where it climbs through zero. */
  trace: Float32Array;
  /** The song by its bass, body and top, 0..1, the newest at `songHead`. */
  bass: Float32Array;
  body: Float32Array;
  top: Float32Array;
  songHead: number;
  /** How much of the next slice has been heard. */
  songSlide: number;
  /** What the song is drawn against: its loudest slice of late. */
  songScale: number;
  /** The bands of the last moments, 0..255 each; `heatHead` counts them all. */
  heat: Uint8Array[];
  heatHead: number;
  heatSlide: number;
  /** Seconds of music drawn, which every motion of its own is timed by. */
  time: number;
  /** Seconds since the last sound. */
  quiet: number;
}

export interface IFigureInput {
  /** The capture at this frame, when the drawing can read it. */
  frame: ILiveFrame | undefined;
  /** What was published last, for audio that cannot be read (another PC's). */
  points: readonly IChartPointData[];
  waveform: readonly number[];
  deltaMs: number;
}

export interface IFigureReader {
  reading: IFigureReading;
  advance(input: IFigureInput): void;
}

export const createFigureReader = (): IFigureReader => {
  const raw = new Float32Array(FIGURE_BANDS);
  const hold = new Float32Array(FIGURE_BANDS);
  const fall = new Float32Array(FIGURE_BANDS);
  const reading: IFigureReading = {
    level: new Float32Array(FIGURE_BANDS),
    peak: new Float32Array(FIGURE_BANDS),
    softLevel: new Float32Array(FIGURE_BANDS),
    softPeak: new Float32Array(FIGURE_BANDS),
    trace: new Float32Array(TRACE_LENGTH),
    bass: new Float32Array(SONG_LENGTH),
    body: new Float32Array(SONG_LENGTH),
    top: new Float32Array(SONG_LENGTH),
    songHead: 0,
    songSlide: 0,
    songScale: 0.05,
    heat: Array.from(
      { length: HEAT_LENGTH },
      () => new Uint8Array(FIGURE_BANDS),
    ),
    heatHead: 0,
    heatSlide: 0,
    time: 0,
    quiet: Number.POSITIVE_INFINITY,
  };
  const cursor = createSampleCursor();
  /** The newest samples of both channels, the last one at the end. */
  let heard = { left: new Float32Array(0), right: new Float32Array(0) };
  let isPrimed = false;
  let real = new Float64Array(0);
  let imaginary = new Float64Array(0);
  let shape = new Float64Array(0);
  let referenceDb = SILENT_DB;
  let traceTop = 0.01;
  /** The two filters that part the song, and the slice being filled. */
  const parts = { low1: 0, low2: 0, mid1: 0, mid2: 0 };
  const slice = { bass: 0, body: 0, top: 0, heard: 0 };

  const pushSlice = () => {
    const head = (reading.songHead + 1) % SONG_LENGTH;
    reading.songHead = head;
    reading.bass[head] = slice.bass;
    reading.body[head] = slice.body;
    reading.top[head] = slice.top;
    slice.bass = 0;
    slice.body = 0;
    slice.top = 0;
  };

  /** Adds the samples in `from`..`to` of a window, after the lost ones. */
  const keepSamples = (
    channels: readonly Float32Array[],
    { from, to, unseen }: ISampleSpan,
    sampleRate: number,
  ) => {
    const size = 2 ** Math.ceil(Math.log2(sampleRate * WINDOW_S));
    if (heard.left.length !== size) {
      heard = { left: new Float32Array(size), right: new Float32Array(size) };
    }
    const right = channels[1] ?? channels[0];
    const added = Math.min(size, to - from);
    const gone = Math.min(size, unseen + added);
    (
      [
        [heard.left, channels[0]],
        [heard.right, right],
      ] as const
    ).forEach(([kept, fresh]) => {
      kept.copyWithin(0, gone);
      kept.fill(0, size - gone, size - added);
      kept.set(fresh.subarray(to - added, to), size - added);
    });
  };

  /** The bands straight from the newest samples, both channels together. */
  const readSpectrum = (sampleRate: number, seconds: number) => {
    const size = heard.left.length;
    if (real.length !== size) {
      real = new Float64Array(size);
      imaginary = new Float64Array(size);
      shape = Float64Array.from(
        { length: size },
        (_, at) =>
          0.42 -
          0.5 * Math.cos((2 * Math.PI * at) / size) +
          0.08 * Math.cos((4 * Math.PI * at) / size),
      );
    }
    // The two channels as one complex signal: one transform for both, and
    // opposite polarities cannot cancel as they would in a sum.
    for (let at = 0; at < size; at += 1) {
      real[at] = heard.left[at] * shape[at];
      imaginary[at] = heard.right[at] * shape[at];
    }
    fftInPlace(real, imaginary, false);
    const powerAt = (bin: number) => {
      const other = size - bin;
      return (
        (real[bin] ** 2 +
          imaginary[bin] ** 2 +
          real[other] ** 2 +
          imaginary[other] ** 2) /
        (size * size * 0.25)
      );
    };
    const binHz = sampleRate / size;
    const lastBin = size / 2 - 1;
    let loudest = SILENT_DB;
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      const hz = BAND_HZ[band];
      const from = hz / HALF_BAND / binHz;
      const to = (hz * HALF_BAND) / binHz;
      let power = 0;
      if (to - from < 1) {
        const bin = Math.min(lastBin - 1, Math.max(1, Math.floor(hz / binHz)));
        const share = Math.min(1, Math.max(0, hz / binHz - bin));
        power = powerAt(bin) * (1 - share) + powerAt(bin + 1) * share;
      } else {
        const end = Math.min(lastBin, Math.ceil(to));
        for (let bin = Math.floor(from); bin <= end; bin += 1) {
          power = Math.max(power, powerAt(bin));
        }
      }
      const db =
        10 * Math.log10(power + 1e-12) +
        TILT_DB_PER_OCTAVE * Math.log2(hz / 1000);
      raw[band] = db;
      loudest = Math.max(loudest, db);
    }
    if (loudest <= SILENT_DB) {
      raw.fill(0);
      return;
    }
    referenceDb = Math.max(loudest, referenceDb - REFERENCE_FALL_DB * seconds);
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      raw[band] = Math.max(0, 1 - (referenceDb - raw[band]) / RANGE_DB) * FULL;
    }
  };

  const readPublished = (points: readonly IChartPointData[]) => {
    raw.fill(0);
    if (points.length < 2) {
      return;
    }
    let at = 0;
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      while (at < points.length - 2 && points[at + 1].x < BAND_HZ[band]) {
        at += 1;
      }
      const gain = Math.max(points[at].y, points[at + 1].y);
      raw[band] =
        Math.max(0, Math.min(1, (gain - MIN_GAIN) / (MAX_GAIN - MIN_GAIN))) *
        FULL;
    }
  };

  const readTrace = (
    samples: Float32Array,
    sampleRate: number,
    seconds: number,
  ) => {
    const { trace } = reading;
    const margin = TRACE_SOFT * 2;
    const usable = samples.length - margin * 2;
    const span = Math.min(
      Math.floor(sampleRate * TRACE_S),
      Math.floor(usable * 0.6),
    );
    const last = samples.length - margin - span;
    let start = last;
    let steepest = 0;
    let slow = samples[margin];
    for (let at = margin; at < last; at += 1) {
      const before = slow;
      slow += (samples[at] - slow) * 0.03;
      if (before <= 0 && slow > 0 && slow - before > steepest) {
        steepest = slow - before;
        start = at;
      }
    }
    let loudest = 0;
    for (let index = 0; index < TRACE_LENGTH; index += 1) {
      const centre = Math.floor(start + (index / (TRACE_LENGTH - 1)) * span);
      let sum = 0;
      let weight = 0;
      for (let near = -TRACE_SOFT; near <= TRACE_SOFT; near += 1) {
        const share = TRACE_SOFT + 1 - Math.abs(near);
        sum += (samples[centre + near * 2] ?? 0) * share;
        weight += share;
      }
      trace[index] = sum / weight;
      loudest = Math.max(loudest, Math.abs(trace[index]));
    }
    if (loudest < TRACE_FLOOR) {
      trace.fill(0);
      return;
    }
    traceTop =
      loudest > traceTop
        ? loudest
        : traceTop + (loudest - traceTop) * (1 - Math.exp(-seconds / 0.22));
    for (let index = 0; index < TRACE_LENGTH; index += 1) {
      trace[index] /= traceTop;
    }
  };

  const readSong = (
    channels: readonly Float32Array[],
    span: ISampleSpan,
    sampleRate: number,
    seconds: number,
  ) => {
    const each = sampleRate / SONG_PER_SECOND;
    const missed = Math.min(SONG_LENGTH, Math.floor(span.unseen / each));
    for (let index = 0; index < missed; index += 1) {
      pushSlice();
    }
    const low = 1 - Math.exp((-2 * Math.PI * 190) / sampleRate);
    const mid = 1 - Math.exp((-2 * Math.PI * 2600) / sampleRate);
    const right = channels[1] ?? channels[0];
    for (let at = span.from; at < span.to; at += 1) {
      const sample = (channels[0][at] + right[at]) / 2;
      parts.low1 += (sample - parts.low1) * low;
      parts.low2 += (parts.low1 - parts.low2) * low;
      parts.mid1 += (sample - parts.mid1) * mid;
      parts.mid2 += (parts.mid1 - parts.mid2) * mid;
      slice.bass = Math.max(slice.bass, Math.abs(parts.low2));
      slice.body = Math.max(slice.body, Math.abs(parts.mid2 - parts.low2));
      slice.top = Math.max(slice.top, Math.abs(sample - parts.mid2) * 1.2);
      slice.heard += 1;
      if (slice.heard >= each) {
        slice.heard -= each;
        pushSlice();
      }
    }
    reading.songSlide = slice.heard / each;
    // Against the loudest slice still on screen, let go slowly.
    let loudest = 0.004;
    for (let age = 0; age < 840; age += 1) {
      const at = (reading.songHead - age + SONG_LENGTH) % SONG_LENGTH;
      loudest = Math.max(loudest, reading.bass[at], reading.body[at]);
    }
    reading.songScale +=
      (loudest - reading.songScale) * (1 - Math.exp(-seconds / 0.35));
  };

  const readSongLevel = (waveform: readonly number[], seconds: number) => {
    cursor.reset();
    isPrimed = false;
    const loudest = waveform.reduce((top, v) => Math.max(top, Math.abs(v)), 0);
    slice.heard += seconds * SONG_PER_SECOND;
    for (; slice.heard >= 1; slice.heard -= 1) {
      slice.bass = loudest;
      slice.body = loudest * 0.7;
      slice.top = loudest * 0.35;
      pushSlice();
    }
    reading.songSlide = slice.heard;
    reading.songScale = Math.max(reading.songScale * 0.995, loudest, 0.004);
    // Only how loud each part was is known, so a plain wave carries it.
    for (let index = 0; index < TRACE_LENGTH; index += 1) {
      const share = index / TRACE_LENGTH;
      const loud = waveform[Math.floor(share * waveform.length)] ?? 0;
      reading.trace[index] =
        (Math.abs(loud) / Math.max(loudest, TRACE_FLOOR)) *
        Math.sin(share * CARRIED_WAVES * 2 * Math.PI);
    }
  };

  // A mean of eighth powers rounds the curve and still reaches its peaks.
  const eighths = new Float32Array(FIGURE_BANDS);
  const soften = (from: Float32Array, into: Float32Array) => {
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      const squared = from[band] * from[band];
      const fourth = squared * squared;
      eighths[band] = fourth * fourth;
    }
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      let sum = 0;
      let weight = 0;
      for (let near = -3; near <= 3; near += 1) {
        const at = band + near;
        if (at >= 0 && at < FIGURE_BANDS) {
          const share = 4 - Math.abs(near);
          sum += eighths[at] * share;
          weight += share;
        }
      }
      into[band] = Math.sqrt(Math.sqrt(Math.sqrt(sum / weight)));
    }
  };

  const moveLevels = (seconds: number) => {
    const { level, peak } = reading;
    const rise = 1 - Math.exp(-seconds / ATTACK_S);
    const release = 1 - Math.exp(-seconds / RELEASE_S);
    for (let band = 0; band < FIGURE_BANDS; band += 1) {
      const before = raw[Math.max(0, band - 1)];
      const after = raw[Math.min(FIGURE_BANDS - 1, band + 1)];
      // Eased into its neighbours, never under its own reading: averaged
      // alone, a lone high note stood at half its real height.
      const target = Math.max(raw[band], (before + 2 * raw[band] + after) / 4);
      const gap = target - level[band];
      level[band] += gap * (gap > 0 ? rise : release);
      if (level[band] >= peak[band]) {
        peak[band] = level[band];
        hold[band] = HOLD_S;
        fall[band] = 0;
      } else if (hold[band] > 0) {
        hold[band] -= seconds;
      } else {
        fall[band] += GRAVITY * seconds;
        peak[band] = Math.max(level[band], peak[band] - fall[band] * seconds);
      }
    }
    soften(level, reading.softLevel);
    soften(peak, reading.softPeak);
  };

  const keepHeat = (seconds: number) => {
    reading.heatSlide += seconds * HEAT_PER_SECOND;
    for (; reading.heatSlide >= 1; reading.heatSlide -= 1) {
      const row = reading.heat[reading.heatHead % HEAT_LENGTH];
      for (let band = 0; band < FIGURE_BANDS; band += 1) {
        row[band] = Math.round(raw[band] * 255);
      }
      reading.heatHead += 1;
    }
  };

  return {
    reading,
    advance: ({ frame, points, waveform, deltaMs }) => {
      // A window that was hidden comes back with the whole gap: not a step.
      const seconds = Math.min(0.25, deltaMs / 1000);
      if (seconds <= 0) {
        return;
      }
      reading.time += seconds;
      const channels = frame?.channelSamples;
      if (frame && channels && channels.length > 0 && frame.sampleRate) {
        const { sampleRate, audioMs } = frame;
        const { length } = channels[0];
        // Nothing new since the last frame: the last reading stands.
        const span = cursor.advance(audioMs, sampleRate, length);
        if (span ?? !isPrimed) {
          keepSamples(
            channels,
            span ?? { from: 0, to: length, unseen: 0 },
            sampleRate,
          );
          isPrimed = true;
          readSpectrum(sampleRate, seconds);
          const [left, right = 0] = frame.channelPeaks;
          readTrace(
            right > left * 1.5 ? heard.right : heard.left,
            sampleRate,
            seconds,
          );
        }
        if (span) {
          readSong(channels, span, sampleRate, seconds);
        }
      } else {
        readPublished(points);
        readSongLevel(waveform, seconds);
      }
      const isSilent = raw.every((value) => value === 0);
      reading.quiet = isSilent ? reading.quiet + seconds : 0;
      moveLevels(seconds);
      keepHeat(seconds);
    },
  };
};
