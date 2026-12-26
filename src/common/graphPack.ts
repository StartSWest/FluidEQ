/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readGraphDrawing, type IGraphDrawing } from './graphDrawing';

/**
 * A graph style pack's recipe (Ivan, 2026-12-13: "packs que luzcan
 * profesionales para las escenas estándar"): one of the graph's own forms
 * worn the way a look the member makes is worn (`customLooks.ts`) - its
 * gradient, its settings and a picture printed inside the figure - so the
 * drawing is the app's own code and a pack published later draws in an
 * installed FluidEQ with no update. The free standard looks are untouched.
 *
 * Read structurally here, because the server holds this file to the same
 * rules before it signs a pack and knows nothing of the forms: the renderer
 * puts the settings through the member's own look reader
 * (`normalizeTuning`), which keeps every number in its range, and a form
 * this app does not draw is a look for a newer FluidEQ (`isGraphStyle`).
 * Its own schema, as the knobs' recipe has: a higher one is too new for
 * this app, kept and named, never drawn wrong.
 */

export const GRAPH_SCHEMA = 1;

/** A form's or a palette's name as the app spells them. */
const WORD = /^[a-z][a-z0-9-]{0,31}$/;
const HEX = /^#[0-9a-f]{6}$/i;
const PICTURE_ID = /^[a-z][a-z0-9-]{0,31}$/;
/** As many points as the member's own gradient may hold (`lookGradient.ts`). */
const MIN_STOPS = 2;
const MAX_STOPS = 8;
/** Settings a look has, with room for later ones; each a number, a switch or a word. */
const MAX_SETTINGS = 40;
const MAX_SETTING_WORD = 32;
/**
 * The picture printed in the figure is a look's texture picture, and a
 * look's picture is at most this long as a data URI (`MAX_TEXTURE_BYTES`
 * in `graphTextures.ts`): a longer one would be dropped where it is drawn.
 */
export const MAX_GRAPH_PICTURE_CHARS = 120 * 1024;

export interface IGraphStop {
  colour: string;
  at: number;
}

export interface IGraphRecipe {
  /** The graph's form it is drawn with (`GraphStyle`). */
  style: string;
  /** How it is coloured (`GraphPalette`); `auto` where the pack says none. */
  palette: string;
  /** Its gradient's points. */
  stops: IGraphStop[];
  /** The look's settings by their names (`ILookTuning`), read again where it is drawn. */
  tuning: Record<string, number | boolean | string>;
  /** The picture printed inside the figure, by its name in the pack. */
  picture?: string;
  /**
   * A drawing of its own (`graphDrawing.ts`), which is what is drawn where the
   * recipe has one. It stands in the recipe and not in place of it, with no
   * number of its own: a FluidEQ from before it leaves out what it does not
   * know and draws the form above, so a style or a theme somebody already
   * bought keeps a graph there (a higher schema was refused, and took it away).
   */
  drawing?: IGraphDrawing;
}

export type TGraphRead =
  | { ok: true; recipe: IGraphRecipe }
  | { ok: false; reason: 'schema' | 'graph' | 'style' | 'stops' | 'picture' };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseStops = (value: unknown): IGraphStop[] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length < MIN_STOPS ||
    value.length > MAX_STOPS
  ) {
    return undefined;
  }
  const stops = value.map((stop) =>
    isRecord(stop) &&
    typeof stop.colour === 'string' &&
    HEX.test(stop.colour) &&
    typeof stop.at === 'number' &&
    Number.isFinite(stop.at) &&
    stop.at >= 0 &&
    stop.at <= 1
      ? { colour: stop.colour.toLowerCase(), at: stop.at }
      : undefined,
  );
  return stops.every((stop): stop is IGraphStop => stop !== undefined)
    ? stops
    : undefined;
};

/** The settings as plain values; anything else is left out, as an unknown setting is. */
const parseTuning = (
  value: unknown,
): Record<string, number | boolean | string> => {
  const tuning: Record<string, number | boolean | string> = {};
  if (!isRecord(value)) {
    return tuning;
  }
  Object.entries(value)
    .slice(0, MAX_SETTINGS)
    .forEach(([name, setting]) => {
      if (!WORD.test(name.toLowerCase()) || name.length > MAX_SETTING_WORD) {
        return;
      }
      if (
        (typeof setting === 'number' && Number.isFinite(setting)) ||
        typeof setting === 'boolean' ||
        (typeof setting === 'string' && WORD.test(setting))
      ) {
        tuning[name] = setting;
      }
    });
  return tuning;
};

/** A graph pack's recipe, or why it cannot be drawn. */
export const readGraphRecipe = (
  value: unknown,
  pictures: Record<string, string>,
): TGraphRead => {
  if (!isRecord(value)) {
    return { ok: false, reason: 'graph' };
  }
  const { schema } = value;
  if (
    typeof schema === 'number' &&
    Number.isInteger(schema) &&
    schema > GRAPH_SCHEMA
  ) {
    return { ok: false, reason: 'schema' };
  }
  if (schema !== GRAPH_SCHEMA) {
    return { ok: false, reason: 'graph' };
  }
  if (typeof value.style !== 'string' || !WORD.test(value.style)) {
    return { ok: false, reason: 'style' };
  }
  const stops = parseStops(value.stops);
  if (stops === undefined) {
    return { ok: false, reason: 'stops' };
  }
  const palette =
    typeof value.palette === 'string' && WORD.test(value.palette)
      ? value.palette
      : 'auto';
  const recipe: IGraphRecipe = {
    style: value.style,
    palette,
    stops,
    tuning: parseTuning(value.tuning),
  };
  if (value.picture !== undefined) {
    const name = value.picture;
    if (
      typeof name !== 'string' ||
      !PICTURE_ID.test(name) ||
      pictures[name] === undefined ||
      pictures[name].length > MAX_GRAPH_PICTURE_CHARS
    ) {
      return { ok: false, reason: 'picture' };
    }
    recipe.picture = name;
  }
  const drawing = readGraphDrawing(value.drawing);
  if (drawing) {
    recipe.drawing = drawing;
  }
  return { ok: true, recipe };
};
