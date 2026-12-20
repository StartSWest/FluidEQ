/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A colour in a look pack (`lookPack.ts`). A pack never carries CSS: a
 * colour is a hex value, one of the window's own colours by name, a colour
 * worked out from one of them, or a mix of two. The app writes the CSS
 * itself from these (`renderer/store/lookPackCss.ts`), so nothing a pack says
 * can reach the stylesheet as text.
 *
 * Worked-out colours are what let a material follow the window: a brushed
 * plate a shade lighter than the window's blocks, whatever its Brightness
 * and Tint.
 */

/** The window's own colours a pack may name. */
export const WINDOW_COLOURS = [
  'surface-base',
  'surface-panel',
  'surface-block',
  'border-panel',
  'text-primary',
  'text-muted',
  'text-faint',
  'edge-tint',
] as const;
export type TWindowColour = (typeof WINDOW_COLOURS)[number];

/** A colour from one of the window's, in OKLCH: lightness moved, chroma scaled, clamped. */
export interface IDerivedColour {
  from: TWindowColour;
  /** Added to the lightness, -0.5 to 0.5. */
  l: number;
  /** The chroma multiplied by, 0 to 2. */
  c: number;
  /** The lightness held between, 0 to 1. */
  min: number;
  max: number;
}

/** `share` of `a` over `b` (or over nothing). */
export interface IMixedColour {
  mix: TLookColour;
  share: number;
  over: TLookColour | 'transparent';
}

export type TLookColour =
  string | TWindowColour | IDerivedColour | IMixedColour;

export const HEX_COLOUR = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
/** How deep a mix may nest: enough for an edge of a mix of a derived colour. */
const MAX_DEPTH = 3;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isWindowColour = (value: unknown): value is TWindowColour =>
  WINDOW_COLOURS.some((name) => name === value);

const numberIn = (
  value: unknown,
  low: number,
  high: number,
  fallback: number,
): number | undefined => {
  if (value === undefined) {
    return fallback;
  }
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= low &&
    value <= high
    ? value
    : undefined;
};

/** A pack's colour as the app will draw it, or undefined for anything else. */
export const parseLookColour = (
  value: unknown,
  depth = 0,
): TLookColour | undefined => {
  if (typeof value === 'string') {
    return HEX_COLOUR.test(value) || isWindowColour(value) ? value : undefined;
  }
  if (!isRecord(value) || depth >= MAX_DEPTH) {
    return undefined;
  }
  if (isWindowColour(value.from)) {
    const l = numberIn(value.l, -0.5, 0.5, 0);
    const c = numberIn(value.c, 0, 2, 1);
    const min = numberIn(value.min, 0, 1, 0);
    const max = numberIn(value.max, 0, 1, 1);
    if (
      l === undefined ||
      c === undefined ||
      min === undefined ||
      max === undefined ||
      min > max
    ) {
      return undefined;
    }
    return { from: value.from, l, c, min, max };
  }
  if ('mix' in value) {
    const mix = parseLookColour(value.mix, depth + 1);
    const share = numberIn(value.share, 0, 1, Number.NaN);
    const over =
      value.over === undefined || value.over === 'transparent'
        ? 'transparent'
        : parseLookColour(value.over, depth + 1);
    if (
      mix === undefined ||
      share === undefined ||
      Number.isNaN(share) ||
      over === undefined
    ) {
      return undefined;
    }
    return { mix, share, over };
  }
  return undefined;
};

/** Three decimals at most, so a number is never written as `1e-7`. */
const num = (value: number) => String(Math.round(value * 1000) / 1000);

/** The CSS the app writes for a pack's colour: only names and numbers it made itself. */
export const lookColourCss = (colour: TLookColour | 'transparent'): string => {
  if (colour === 'transparent') {
    return 'transparent';
  }
  if (typeof colour === 'string') {
    return HEX_COLOUR.test(colour) ? colour.toLowerCase() : `var(--${colour})`;
  }
  if ('from' in colour) {
    const lightness = `clamp(${num(colour.min)}, calc(l + ${num(colour.l)}), ${num(colour.max)})`;
    return `oklch(from var(--${colour.from}) ${lightness} calc(c * ${num(colour.c)}) h)`;
  }
  return `color-mix(in srgb, ${lookColourCss(colour.mix)} ${num(colour.share * 100)}%, ${lookColourCss(colour.over)})`;
};
