/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { readSurface, type TSurfaceName } from '../utils/theme';

/**
 * The DSP graphs' own drawing colours that follow a Plus scene, as `r, g, b`
 * for the canvas to add its alpha to. Each is a token on the root (App.scss):
 * the colour these were always drawn in, and under a scene's tint one of the
 * scene's colours, so a tinted DSP page draws in two of them instead of one.
 * The series that mean something of their own — hum's sky blue, the clicks'
 * green, the exciter's high band — keep their colours: a page with five
 * series cannot tell them apart in a theme's two.
 */

const HEX = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i;

const channelsOf = (name: TSurfaceName, fallback: string) => {
  const match = HEX.exec(readSurface(name, ''));
  if (!match) {
    return fallback;
  }
  const [, red, green, blue] = match;
  return `${parseInt(red, 16)}, ${parseInt(green, 16)}, ${parseInt(blue, 16)}`;
};

/**
 * What a stage outputs — the forged bass, the punch's sustain, the
 * maximizer's wave, the master's short-term loudness: teal, or the scene's
 * "on" colour.
 */
export const baseCurveInk = () =>
  channelsOf('--dsp-base-curve', '64, 214, 200');

/** The spectrum a stage passes on, under its curves: white, or the scene's "on" colour. */
export const outputInk = () => channelsOf('--dsp-output', '255, 255, 255');

/** What a stage actually did to the sound — the hiss taken off: violet, or the scene's accent. */
export const appliedInk = () => channelsOf('--dsp-applied', '197, 138, 249');

/**
 * The second series beside a stage's output — the bass forge's low side,
 * the punch's ducking, the exciter's low band: sky blue, or the scene's
 * light accent.
 */
export const skyInk = () => channelsOf('--dsp-sky', '84, 200, 255');

/** The stereo field and the width drawn from it: pale blue, or the scene's "on" colour. */
export const fieldInk = () => channelsOf('--dsp-field', '150, 205, 255');

/**
 * The EQ page's live spectrum under the curve: the accent, or the scene's
 * "on" colour, so the curve and what it shapes are two colours.
 */
export const spectrumInk = () => channelsOf('--dsp-spectrum', '0, 229, 207');

/**
 * The amber a pair's other side is drawn in where the window has no two
 * colours to draw it in. It follows the side of the window: `$amber` is a
 * light for a dark window and measured 1.8:1 on a white one, where every
 * series in it was a faint line and a fainter word. A light window gives the
 * caution ink its deep amber (`--ink-caution`, App.scss), about 6:1 on
 * white; a dark window leaves it unset, so the amber stands.
 */
const amberInk = () => channelsOf('--ink-caution', '255, 176, 89');

/**
 * The other side of a pair whose first side is the second colour
 * (`baseCurveInk`): the de-esser's cut, what the maximizer held down, the
 * punch's transient, the forge's high side, the exciter's Organic, the
 * field's correlation mark. The theme's first colour, so a page is drawn in
 * the theme's two (Ivan, 2026-12-22: "they should be like primary and sec
 * colors on the theme"); amber on a window of one colour, where the pair
 * would be one line.
 */
export const counterInk = () => channelsOf('--dsp-counter', amberInk());

/**
 * The same, on a page whose first colour is already a series: the noise floor
 * beside the hiss taken off, the steps calmed beside the steps lifted, the
 * master's target over its loudness, the equaliser's threshold over its
 * curve. The first colour's lighter shade, its deeper one on white.
 */
export const asideInk = () => channelsOf('--dsp-aside', amberInk());

/** The same colours for the legends, which the stylesheet can mix. */
export const COUNTER_CSS = 'var(--dsp-counter, var(--ink-caution, #ffb059))';
export const ASIDE_CSS = 'var(--dsp-aside, var(--ink-caution, #ffb059))';
export const BASE_CURVE_CSS = 'var(--dsp-base-curve)';
export const SKY_CSS = 'var(--dsp-sky)';
export const SPECTRUM_CSS = 'var(--dsp-spectrum)';
