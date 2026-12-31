/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';

/**
 * THE COLOUR OF THE THEME ON VIEW, for the line across their window and the
 * button that starts it, so what is offered is in the colours of what is
 * looked at. The themes that come with the app bring theirs; a theme of the
 * Store's is read off its own picture, for its file is not here.
 */

type TColour = [number, number, number];

/** Each a quarter of one of the six hues: narrow enough to keep a rose from a red. */
const HUES = 24;
/** Less colour than this over the whole picture, and there is none to take. */
const LEAST = 0.0008;
/** Dark words are written on it, and it is read on a dark pane. */
const LIGHT_ENOUGH = 0.32;
const VIVID_ENOUGH = 0.62;

const linear = (value: number) =>
  value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
const luminance = ([red, green, blue]: TColour) =>
  0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue);

/** From 0 to 6. */
const hueOf = ([red, green, blue]: TColour): number => {
  const most = Math.max(red, green, blue);
  const range = most - Math.min(red, green, blue);
  if (range === 0) {
    return 0;
  }
  if (most === red) {
    return ((green - blue) / range + 6) % 6;
  }
  return most === green ? (blue - red) / range + 2 : (red - green) / range + 4;
};

const fromHsl = (hue: number, vivid: number, light: number): TColour => {
  const at = (place: number) => {
    const turn = (place + hue * 2) % 12;
    return (
      light -
      vivid *
        Math.min(light, 1 - light) *
        Math.max(-1, Math.min(turn - 3, 9 - turn, 1))
    );
  };
  return [at(0), at(8), at(4)];
};

/** Lighter by its own hue and never by adding white: a dark red comes out red. */
const readable = (colour: TColour): TColour => {
  const most = Math.max(...colour);
  const least = Math.min(...colour);
  const hue = hueOf(colour);
  let light = (most + least) / 2;
  const vivid = Math.min(
    1,
    Math.max(VIVID_ENOUGH, (most - least) / (1 - Math.abs(2 * light - 1))),
  );
  let found = fromHsl(hue, vivid, light);
  while (luminance(found) < LIGHT_ENOUGH) {
    light += 0.02;
    found = fromHsl(hue, vivid, light);
  }
  return found;
};

/** The colour that stands out of a picture's pixels (RGBA), or none. */
export const tintOf = (pixels: ArrayLike<number>): string | undefined => {
  const found = Array.from({ length: HUES }, () => ({
    weight: 0,
    sum: [0, 0, 0] as TColour,
  }));
  for (let at = 0; at + 3 < pixels.length; at += 4) {
    const colour: TColour = [
      pixels[at] / 255,
      pixels[at + 1] / 255,
      pixels[at + 2] / 255,
    ];
    // Vivid and bright, twice over: a little of a lit button outweighs all of
    // a brown wall.
    const weight = (Math.max(...colour) - Math.min(...colour)) ** 3;
    const hue = found[Math.floor((hueOf(colour) / 6) * HUES) % HUES];
    hue.weight += weight;
    colour.forEach((value, part) => {
      hue.sum[part] += weight * value;
    });
  }
  const around = (at: number) =>
    found[at].weight +
    0.5 *
      (found[(at + 1) % HUES].weight + found[(at + HUES - 1) % HUES].weight);
  const best = found.reduce(
    (chosen, _hue, at) => (around(at) > around(chosen) ? at : chosen),
    0,
  );
  const { weight, sum } = found[best];
  if (weight === 0 || around(best) < (pixels.length / 4) * LEAST) {
    return undefined;
  }
  return `#${readable([sum[0] / weight, sum[1] / weight, sum[2] / weight])
    .map((value) =>
      Math.round(Math.min(1, Math.max(0, value)) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

let tint: string | undefined;
const listeners = new Set<() => void>();

export const setDressTint = (next: string | undefined) => {
  if (next !== tint) {
    tint = next;
    listeners.forEach((listener) => listener());
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => tint;

/** The colour on view, or none: then everything keeps the window's own. */
export const useDressTint = (): string | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);
