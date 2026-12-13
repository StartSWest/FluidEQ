/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { parseLookColour } from './lookPackColour';
import {
  CONTROL_COLOURS,
  type IControlLayer,
  type TControlColour,
  type TControlRole,
} from './controlsPack';

// What every reader of a knobs-and-sliders pack shares (`controlsPack.ts`
// says the format, `controlsPackRead.ts` reads its parts): the bounds, a
// colour, and a picture layer.

/**
 * Layers a part may have: three states, each in two windows, each a picture
 * with what its colour paints under and over it, is eighteen, which the
 * handles that left the app for the Store needed.
 */
export const MAX_LAYERS = 24;
export const MAX_STROKES = 6;
export const MAX_STOPS = 8;
const MAX_DEPTH = 3;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A number in bounds, its fallback when unset, or undefined for anything else. */
export const numberIn = (
  value: unknown,
  low: number,
  high: number,
  fallback?: number,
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

/** One of `choices`, its fallback when unset, or undefined for anything else. */
export const oneOf = <T extends string>(
  value: unknown,
  choices: readonly T[],
  fallback?: T,
): T | undefined => {
  if (value === undefined) {
    return fallback;
  }
  return choices.find((choice) => choice === value);
};

const isRole = (value: unknown): value is TControlRole =>
  CONTROL_COLOURS.some((role) => role === value);

/** A control's colour as the app will draw it, or undefined for anything else. */
export const parseControlColour = (
  value: unknown,
  depth = 0,
): TControlColour | undefined => {
  if (isRole(value)) {
    return value;
  }
  if (isRecord(value) && depth < MAX_DEPTH) {
    if (isRole(value.from)) {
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
    // A mix with one of the control's own colours in it is read here; any
    // other is the pack's own kind of colour.
    if ('mix' in value) {
      const mix = parseControlColour(value.mix, depth + 1);
      const share = numberIn(value.share, 0, 1);
      const over =
        value.over === undefined || value.over === 'transparent'
          ? 'transparent'
          : parseControlColour(value.over, depth + 1);
      return mix === undefined || share === undefined || over === undefined
        ? undefined
        : { mix, share, over };
    }
  }
  return parseLookColour(value, depth);
};

export const parseLayer = <TWhen extends string>(
  value: unknown,
  pictures: Record<string, string>,
  whens: readonly TWhen[],
): IControlLayer<TWhen> | undefined => {
  if (
    !isRecord(value) ||
    typeof value.picture !== 'string' ||
    pictures[value.picture] === undefined
  ) {
    return undefined;
  }
  const x = numberIn(value.x, -0.5, 1.5, 0.5);
  const y = numberIn(value.y, -0.5, 1.5, 0.5);
  const w = numberIn(value.w, 0.01, 2, 1);
  const h = numberIn(value.h, 0.01, 2, 1);
  const opacity = numberIn(value.opacity, 0, 1, 1);
  const when = oneOf(value.when, whens, whens[0]);
  const window = oneOf(value.window, ['dark', 'light'] as const);
  const paint =
    value.paint === undefined ? undefined : parseControlColour(value.paint);
  const blend = oneOf(value.blend, ['add'] as const);
  // A stencil the app cannot fill would be drawn in the picture's own
  // colours, which were never meant to be seen: the layer is dropped.
  if (
    x === undefined ||
    y === undefined ||
    w === undefined ||
    h === undefined ||
    opacity === undefined ||
    when === undefined ||
    (value.window !== undefined && window === undefined) ||
    (value.paint !== undefined && paint === undefined) ||
    // A way of laying colour this app does not know would be laid flat.
    (value.blend !== undefined && (blend === undefined || paint === undefined))
  ) {
    return undefined;
  }
  return {
    picture: value.picture,
    x,
    y,
    w,
    h,
    opacity,
    when,
    ...(paint === undefined ? {} : { paint }),
    ...(blend === undefined ? {} : { blend }),
    ...(window === undefined ? {} : { window }),
  };
};

export const layersOf = <TWhen extends string>(
  value: unknown,
  pictures: Record<string, string>,
  whens: readonly TWhen[],
): IControlLayer<TWhen>[] =>
  Array.isArray(value)
    ? value
        .slice(0, MAX_LAYERS)
        .map((layer) => parseLayer(layer, pictures, whens))
        .filter((layer): layer is IControlLayer<TWhen> => layer !== undefined)
    : [];
