/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The whole spectrum a scene can be handed (contract 11): `uSpectrumFull`,
 * from 10 Hz up to wherever the measurement stops, beside `uSpectrum`'s
 * 20 Hz to 20 kHz.
 *
 * WHY A SECOND INPUT. The graph plots 10 Hz to 20 kHz by default and up to
 * 10 Hz to 30 kHz (`graphFrequencyRanges.ts`), and a scene was handed only
 * the shared points' 20 Hz to 20 kHz, so everything a scene drew past those
 * two lines was its edge reading carried on (Ivan, 2026-12-09: "is the what
 * to listen broken not providing the full 10 Hz to 30k spectrum for all graph
 * modes? fix it"). Every published scene reads `uSpectrum` as exactly that
 * span across 0..1, so it cannot widen by a byte; the wider reading is a new
 * name, which a FluidEQ that lacks it fails to compile and draws the scene's
 * own fallback for (the forward-compatibility rule).
 *
 * THE AXIS IS FIXED, never the view's: `u = log2(f / 10 Hz) / 12`, twelve
 * octaves from 10 Hz to 40.96 kHz, 64 texels to the octave. Each texel's
 * CENTRE holds its own frequency, so a linear fetch at `u` reads `f` itself;
 * the 512-texel `uSpectrum` puts its ends on its first and last texel
 * instead, which a fetch reads half a texel stretched.
 *
 * NOTHING IS INVENTED. Past the measurement - above Nyquist (22.05 kHz at
 * 44.1 kHz, 24 kHz at 48 kHz; 30 kHz, the analyser's top, only from 96 kHz)
 * or below and above a producer that only has 20 Hz to 20 kHz - every texel
 * is 0, and `uSpectrumFullData` says which texels hold measured sound, so a
 * scene can tell "silent" from "nothing was measured here".
 *
 * The same scale as `uSpectrum`: 0 at forty decibels under the programme's
 * peak, 1 at the peak, with the graph's analyser slope applied.
 */

/** The axis's bottom, `u = 0`: the graph's lowest frequency. */
export const SPECTRUM_FULL_LOW_HZ = 10;

/** Octaves across the axis: 10 Hz to 40.96 kHz. */
export const SPECTRUM_FULL_OCTAVES = 12;

/** Texels across the axis: 64 to an octave. */
export const SPECTRUM_FULL_TEXELS = 768;

/** The axis's top, `u = 1`. */
export const SPECTRUM_FULL_HIGH_HZ =
  SPECTRUM_FULL_LOW_HZ * 2 ** SPECTRUM_FULL_OCTAVES;

/** Where `hz` stands on the axis, 0 at 10 Hz, 1 at 40.96 kHz; unclamped. */
export const spectrumFullU = (hz: number): number =>
  Math.log2(hz / SPECTRUM_FULL_LOW_HZ) / SPECTRUM_FULL_OCTAVES;

/** The frequency at `u` on the axis. */
export const spectrumFullHzAt = (u: number): number =>
  SPECTRUM_FULL_LOW_HZ * 2 ** (u * SPECTRUM_FULL_OCTAVES);

/** The centre of texel `texel`, as a fetch's `u`. */
export const spectrumFullTexelU = (texel: number): number =>
  (texel + 0.5) / SPECTRUM_FULL_TEXELS;

/** The frequency texel `texel` holds. */
export const spectrumFullTexelHz = (texel: number): number =>
  spectrumFullHzAt(spectrumFullTexelU(texel));

/**
 * `uSpectrumFullData`: the centres of the first and last texels that hold
 * measured sound, as fetch positions. Clamping a reading's `u` into it reads
 * the measurement's own end, never the zeros past it. Both 0 when nothing
 * holds any.
 */
export type TSpectrumFullData = readonly [number, number];

export const NO_SPECTRUM_FULL_DATA: TSpectrumFullData = Object.freeze([
  0, 0,
] as const);

/** The texels whose frequencies lie from `fromHz` to `toHz`, as a range. */
const texelSpan = (fromHz: number, toHz: number) => {
  const first = Math.max(
    0,
    Math.ceil(spectrumFullU(fromHz) * SPECTRUM_FULL_TEXELS - 0.5 - 1e-9),
  );
  const last = Math.min(
    SPECTRUM_FULL_TEXELS - 1,
    Math.floor(spectrumFullU(toHz) * SPECTRUM_FULL_TEXELS - 0.5 + 1e-9),
  );
  return { first, last };
};

/** `uSpectrumFullData` for a measurement from `fromHz` to `toHz`. */
export const spectrumFullDataFor = (
  fromHz: number,
  toHz: number,
): TSpectrumFullData => {
  if (!(fromHz > 0) || !(toHz >= fromHz)) {
    return NO_SPECTRUM_FULL_DATA;
  }
  const { first, last } = texelSpan(fromHz, toHz);
  return last < first
    ? NO_SPECTRUM_FULL_DATA
    : [spectrumFullTexelU(first), spectrumFullTexelU(last)];
};

/** A point of a measurement: its frequency in Hz and its level in dB. */
export interface ISpectrumFullPoint {
  x: number;
  y: number;
}

const clampByte = (unit: number): number =>
  Number.isFinite(unit) ? Math.round(Math.min(1, Math.max(0, unit)) * 255) : 0;

/**
 * `points` - ascending in frequency, from wherever the measurement starts to
 * wherever it stops - laid on the axis: each texel inside them interpolated
 * on a log frequency scale between the two points either side, normalised
 * over `minGain` to `maxGain`, and every texel outside them 0. Returns
 * `uSpectrumFullData` for what was laid. A NaN is silence, not full scale.
 */
export const fillSpectrumFullTexels = (
  points: readonly ISpectrumFullPoint[],
  out: Uint8Array,
  minGain: number,
  maxGain: number,
): TSpectrumFullData => {
  out.fill(0);
  const count = points.length;
  if (count === 0) {
    return NO_SPECTRUM_FULL_DATA;
  }
  const depth = Math.max(1e-6, maxGain - minGain);
  const fromHz = points[0].x;
  const toHz = points[count - 1].x;
  const data = spectrumFullDataFor(fromHz, toHz);
  if (data === NO_SPECTRUM_FULL_DATA) {
    return data;
  }
  const { first, last } = texelSpan(fromHz, toHz);
  let upper = 0;
  for (let texel = first; texel <= last; texel += 1) {
    const hz = spectrumFullTexelHz(texel);
    while (upper < count - 1 && points[upper].x < hz) {
      upper += 1;
    }
    const lower = Math.max(0, upper - 1);
    const a = points[lower];
    const b = points[upper];
    const span = Math.log2(b.x / a.x);
    const t =
      lower === upper || !(span > 0)
        ? 0
        : Math.min(1, Math.max(0, Math.log2(hz / a.x) / span));
    const y = a.y + (b.y - a.y) * t;
    out[texel] = clampByte((y - minGain) / depth);
  }
  return data;
};

/** `uSpectrum`'s own span, which a producer with nothing wider carries. */
const BAND_LOW_HZ = 20;
const BAND_HIGH_HZ = 20000;

/**
 * The 512-texel 20 Hz to 20 kHz spectrum (`fillSpectrumTexels`: texel `i`
 * at `i / 511` along that span) laid on the full axis, for a producer that
 * measures nothing wider: a window handed points from elsewhere, a lamp, an
 * older recording. Honest - the texels under 20 Hz and over 20 kHz stay 0
 * and the returned data says the measurement is 20 Hz to 20 kHz - so the
 * input is never missing, and never more than was heard.
 */
export const fillSpectrumFullFromBand = (
  spectrum: Uint8Array,
  out: Uint8Array,
): TSpectrumFullData => {
  out.fill(0);
  const places = bandPlacesFor(spectrum.length);
  if (!places) {
    return NO_SPECTRUM_FULL_DATA;
  }
  const { first, lower, t } = places;
  const last = spectrum.length - 1;
  for (let at = 0; at < lower.length; at += 1) {
    const below = lower[at];
    const above = Math.min(last, below + 1);
    out[first + at] = Math.round(
      spectrum[below] * (1 - t[at]) + spectrum[above] * t[at],
    );
  }
  return BAND_DATA;
};

const BAND_DATA = spectrumFullDataFor(BAND_LOW_HZ, BAND_HIGH_HZ);

/**
 * Where each full texel inside 20 Hz-20 kHz falls among a band spectrum's
 * `length` texels: worked out once per length, so laying a frame is a lerp a
 * texel and no logarithms, sixty times a second.
 */
let bandPlaces:
  | { length: number; first: number; lower: Uint16Array; t: Float32Array }
  | undefined;

const bandPlacesFor = (length: number) => {
  if (length < 2) {
    return undefined;
  }
  if (bandPlaces?.length === length) {
    return bandPlaces;
  }
  const last = length - 1;
  const span = texelSpan(BAND_LOW_HZ, BAND_HIGH_HZ);
  const count = span.last - span.first + 1;
  const lower = new Uint16Array(count);
  const t = new Float32Array(count);
  const decades = Math.log(BAND_HIGH_HZ / BAND_LOW_HZ);
  for (let at = 0; at < count; at += 1) {
    const along =
      (Math.log(spectrumFullTexelHz(span.first + at) / BAND_LOW_HZ) / decades) *
      last;
    lower[at] = Math.min(last, Math.max(0, Math.floor(along)));
    t[at] = Math.min(1, Math.max(0, along - lower[at]));
  }
  bandPlaces = { length, first: span.first, lower, t };
  return bandPlaces;
};

export const createSpectrumFullTexels = () =>
  new Uint8Array(SPECTRUM_FULL_TEXELS);
