/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TArtColour } from './instrumentArt';

/**
 * THE TOP WAVE IN A PACK'S OWN MATERIALS (Ivan, 2026-12-22: "a normal wave
 * with something of the theme ... waves and spectrums and LEDs"). `waveArt.ts`
 * draws figures from colours; a strip draws the instruments of audio from the
 * pack's pictures, moved by the same music:
 *
 *   - `bars`: a spectrum's or a waveform's bars, each a column of the pack's
 *     material uncovered as high as it reads, with a cap that rides on its
 *     tip (snow, a polished end), or a ladder of LEDs;
 *   - `band`: a picture between two lines, stretched to fill it or uncovered
 *     by it: a waveform's body, the ground under a spectrum's line;
 *   - `line`: the line itself: a trace, a peak held;
 *   - `plate`: a picture that stands still behind them, its ends kept whole.
 *
 * Every length is in the strip's own units: the strip is `height` of them
 * tall whatever the pane is, so a bar keeps its shape and a wider pane holds
 * more of them. Nothing moves by the clock but the song going by: a drift
 * runs only as fast as the music is loud, and rests with it.
 *
 * It is a field of its own on the wave's recipe, beside `art`: an app that
 * does not know it draws the `art` or the form it always drew. Read as
 * forward-compatibly as the rest: a layer that cannot be read is left out,
 * and with none left there is no strip.
 */

/** A picture for both windows, or one for each side of the Brightness. */
export type TStripPicture = string | { dark: string; light: string };

/**
 * How the music is laid across the strip: low notes at the left, high at the
 * right, at the level the graph reads them. A pack cannot bend either: the
 * strip is an instrument before it is a picture (Ivan, 2026-12-22: "that
 * marks real values").
 */
export interface IStripReading {
  /** The spectrum, the sound's own trace, or the song's last moments running left. */
  from: 'spectrum' | 'wave' | 'song';
  /** Half-lives in milliseconds: up to a louder reading, down to a softer. */
  rise: number;
  fall: number;
  /** Readings kept across the strip. */
  detail: number;
  /** The units over which the figure closes at the two ends, from `inset` in. */
  taper: number;
  inset: number;
  /** The song's seconds the strip holds, for `song`. */
  seconds: number;
}

export const STRIP_CURVES = ['flat', 'crest', 'swing'] as const;

/**
 * A line across the strip. `y` is where it rests, in units from the strip's
 * top; `reach` how far full level carries it, up when positive.
 */
export interface IStripCurve {
  /** `flat` stays, `crest` follows the music, `swing` swings either side of its rest by it. */
  form: (typeof STRIP_CURVES)[number];
  y: number;
  reach: number;
  /** A swing's length. */
  length: number;
  /** How far a swing swings in silence. */
  sag: number;
  /** How fast a swing travels at full level, in units a second. */
  drift: number;
  /** Where in its cycle a swing starts, 0 to 1. */
  start: number;
}

export const STRIP_ANCHORS = ['foot', 'middle', 'top'] as const;

export interface IStripBars {
  kind: 'bars';
  /** One whole bar at full level, or several side by side taken in turn. */
  picture: TStripPicture;
  frames: number;
  /** Bars to each frame, before the next. */
  group: number;
  pitch: number;
  width: number;
  /** Bare units left at each end. */
  inset: number;
  /** Standing on `y`, hanging from it, or mirrored either side of it. */
  anchor: (typeof STRIP_ANCHORS)[number];
  y: number;
  /** A bar's height in silence, and how much full level adds; each way, for `middle`. */
  least: number;
  reach: number;
  /** What of the picture rides on the tip, in units. */
  cap: number;
  /** A LED's height, for a ladder: whole ones, the last lit by as much as it is reached. */
  segment: number;
  /** The tip alone, without its bar: a mark left where the bar has been. */
  isMark: boolean;
  alpha: number;
  adds: boolean;
}

export interface IStripBand {
  kind: 'band';
  picture: TStripPicture;
  top: IStripCurve;
  foot: IStripCurve;
  tile: number;
  /** `stretch` fits the picture between the lines; `still` uncovers it. */
  how: 'stretch' | 'still';
  inset: number;
  alpha: number;
  adds: boolean;
}

export interface IStripPlate {
  kind: 'plate';
  picture: TStripPicture;
  y: number;
  height: number;
  /** The picture's own width, and what of it stands whole at each end. */
  width: number;
  left: number;
  right: number;
  /** Whether what is between the ends repeats, or stretches. */
  repeats: boolean;
  inset: number;
  alpha: number;
  adds: boolean;
}

export interface IStripLine {
  kind: 'line';
  on: IStripCurve;
  colour: TArtColour;
  width: number;
  /** A dash and its gap, in units; unset, whole. */
  dash?: [number, number];
  inset: number;
  alpha: number;
  adds: boolean;
}

/** Which reading a layer shows: the level now, or the peak it has just held. */
export type TStripReads = 'now' | 'peak';

export type TStripFigure = IStripBars | IStripBand | IStripPlate | IStripLine;

export type TStripLayer = TStripFigure & { reads: TStripReads };

export interface IWaveStrip {
  height: number;
  reading: IStripReading;
  layers: TStripLayer[];
}
