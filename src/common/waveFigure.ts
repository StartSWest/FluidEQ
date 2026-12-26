/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE TOP WAVE AS ONE OF AUDIO'S OWN INSTRUMENTS (Ivan, 2026-12-22: "a normal
 * wave with something of the theme ... waves and spectrums and LEDs"), drawn
 * with light in the pack's colours over the whole height of the title bar's
 * pane. Beside `art` in a wave recipe: an app without it draws the recipe's
 * form or `art`, as it always did.
 *
 *   ridge     a filled spectrum with snow lying on it
 *   scope     an oscilloscope, the last traces still glowing
 *   lamps     the LED tower of a hi-fi
 *   deck      the song going by as a DJ deck shows it, by bass, voice and top
 *   threads   five crossing lines, one for each part of the sound
 *   pills     round lit bars standing in snow, or on a rail
 *   points    a field of points that grow as the sound reaches them
 *   heat      a spectrogram: the louder, the hotter
 *   capsules  fine bars from the middle, a hairline where the peaks were
 *   curve     the studio analyser: a filled curve and its held peaks
 */
export const WAVE_FIGURES = [
  'ridge',
  'scope',
  'lamps',
  'deck',
  'threads',
  'pills',
  'points',
  'heat',
  'capsules',
  'curve',
] as const;

export type TWaveFigureName = (typeof WAVE_FIGURES)[number];

/** How many colours each figure is drawn in, in the order its drawer names. */
const COLOURS: Record<TWaveFigureName, number> = {
  ridge: 4,
  scope: 4,
  lamps: 4,
  deck: 4,
  threads: 5,
  pills: 5,
  points: 4,
  heat: 6,
  capsules: 3,
  curve: 3,
};

/**
 * The one small thing a theme adds to its figure. A figure takes only its own:
 *
 *   rising    a ridge's powder floats up, as sparks and pollen do
 *   stitched  a trace, or the capsules' hairline, sewn instead of drawn
 *   filled    a trace over its own light
 *   round     lamps as small bulbs
 *   rail      pills on a flat rail in place of snow
 *   square, diamond, flake   the shape of a field's points
 */
const TOUCHES = {
  ridge: ['rising'],
  scope: ['stitched', 'filled'],
  lamps: ['round'],
  deck: [],
  threads: [],
  pills: ['rail'],
  points: ['square', 'diamond', 'flake'],
  heat: [],
  capsules: ['stitched'],
  curve: [],
} as const satisfies Record<TWaveFigureName, readonly string[]>;

export type TWaveTouch = (typeof TOUCHES)[TWaveFigureName][number];

export interface IWaveFigure {
  figure: TWaveFigureName;
  touch?: TWaveTouch;
  /** Its colours on a dark window and on a light one. */
  dark: string[];
  light: string[];
}

const HEX = /^#[0-9a-f]{6}$/i;

const readColours = (value: unknown, count: number): string[] | undefined =>
  Array.isArray(value) &&
  value.length === count &&
  value.every((colour) => typeof colour === 'string' && HEX.test(colour))
    ? value.map((colour: string) => colour.toLowerCase())
    : undefined;

/** A figure as this app can draw it, or none: the recipe then draws the rest. */
export const readWaveFigure = (value: unknown): IWaveFigure | undefined => {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const {
    figure: named,
    touch: added,
    dark,
    light,
  } = value as Record<string, unknown>;
  const figure = WAVE_FIGURES.find((name) => name === named);
  if (!figure) {
    return undefined;
  }
  const night = readColours(dark, COLOURS[figure]);
  const day = readColours(light, COLOURS[figure]);
  if (!night || !day) {
    return undefined;
  }
  // A touch this app does not know leaves the figure without one.
  const touches: readonly TWaveTouch[] = TOUCHES[figure];
  const touch = touches.find((name) => name === added);
  return { figure, dark: night, light: day, ...(touch ? { touch } : {}) };
};
