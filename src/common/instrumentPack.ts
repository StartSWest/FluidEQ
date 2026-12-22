/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readMeterArt, type IMeterArt } from './meterArt';
import type { IMeterObject } from './meterObject';
import readMeterObject from './meterObjectRead';
import type { IWaveStrip } from './waveStrip';
import readWaveStrip from './waveStripReader';
import { METER_STYLES, type MeterStyle } from './meterStyles';
import { readWaveArt, type IWaveArt } from './waveArt';
import { WAVEFORM_STYLES, type WaveformStyle } from './waveformStyles';

/**
 * THE TOP WAVE AND THE OUTPUT METER AS LOOKS (Ivan, 2026-12-14: "put the
 * meter and top wave in the store"). Each pack is one of the forms the
 * instrument already draws, worn in the pack's own colours: the title bar's
 * wave takes one of its 22 styles, the side bar's meter one of its 10, and
 * the pack gives each the inks those forms already paint with — a dark
 * window's and a light window's, since one colour that reads on both does
 * not exist — and how far it glows. Nothing a pack brings is run: colours,
 * numbers in bounds and names from the app's own lists, read again by the
 * same drawers every other style is drawn by. A form added after this app is
 * a newer recipe (`schema`), kept for a newer FluidEQ and never drawn wrong.
 *
 * The server reads the same rules before it signs a pack
 * (`supabase/functions/_shared/lookpack.ts`).
 */

export const INSTRUMENT_SCHEMA = 1;

const HEX = /^#[0-9a-f]{6}$/i;
const MIN_STOPS = 2;
const MAX_STOPS = 8;
/** The widest glow, in CSS pixels: past it the figure dissolves into its haze. */
export const MAX_INSTRUMENT_GLOW = 24;

export interface IWaveStop {
  colour: string;
  at: number;
}

/** The wave's inks on one side of the Brightness. */
export interface IWaveInks {
  /** Its colours left to right across the pane, low notes first. */
  stops: IWaveStop[];
  /** The figure's bright edge and its peaks. */
  light: string;
  /** What stands unlit: the grids and cells a style draws its figure over. */
  unlit: string;
  /** How strongly the body under the edge is filled, 0 to 1. */
  body: number;
}

export interface IWaveRecipe {
  style: WaveformStyle;
  dark: IWaveInks;
  light: IWaveInks;
  glow: number;
  /** The wave's own drawing (`waveArt.ts`); its form and inks are what an app without it draws. */
  art?: IWaveArt;
  /** The wave built from the pack's materials (`waveStrip.ts`), in place of both where it can be read. */
  strip?: IWaveStrip;
}

/** The meter's inks on one side of the Brightness. */
export interface IMeterInksRecipe {
  /** The level while it is safe. */
  safe: string;
  /** Hot, over and clipping, the warnings it climbs through. */
  hot: string;
  over: string;
  clip: string;
  /** The channel's well, and its unlit lamps. */
  well: string;
  unlit: string;
}

export interface IMeterRecipe {
  style: MeterStyle;
  dark: IMeterInksRecipe;
  light: IMeterInksRecipe;
  glow: number;
  /** The meter's own drawing (`meterArt.ts`); its form and inks are what an app without it draws. */
  art?: IMeterArt;
  /** The meter as an object of the pack's own pictures (`meterObject.ts`); an app without it draws `art`. */
  object?: IMeterObject;
}

/** Why a recipe cannot be drawn; `schema` means too new for this app. */
export type TInstrumentRefusal = 'schema' | 'recipe' | 'inks';

export type TInstrumentRead<T> =
  { ok: true; recipe: T } | { ok: false; reason: TInstrumentRefusal };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const hex = (value: unknown): string | undefined =>
  typeof value === 'string' && HEX.test(value)
    ? value.toLowerCase()
    : undefined;

const fraction = (value: unknown): number | undefined =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= 1
    ? value
    : undefined;

/** A glow in bounds, or none: a missing or wild one draws flat, never refuses. */
const glowOf = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(MAX_INSTRUMENT_GLOW, Math.max(0, value))
    : 0;

/**
 * A recipe's schema: a newer one is `schema` (too new for this app), a
 * missing or wrong one `recipe`.
 */
const checkSchema = (
  value: Record<string, unknown>,
): 'schema' | 'recipe' | undefined => {
  const { schema } = value;
  if (
    typeof schema === 'number' &&
    Number.isInteger(schema) &&
    schema > INSTRUMENT_SCHEMA
  ) {
    return 'schema';
  }
  return schema === INSTRUMENT_SCHEMA ? undefined : 'recipe';
};

const parseStops = (value: unknown): IWaveStop[] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length < MIN_STOPS ||
    value.length > MAX_STOPS
  ) {
    return undefined;
  }
  const stops = value.map((stop) => {
    if (!isRecord(stop)) {
      return undefined;
    }
    const colour = hex(stop.colour);
    const at = fraction(stop.at);
    return colour !== undefined && at !== undefined
      ? { colour, at }
      : undefined;
  });
  return stops.every((stop): stop is IWaveStop => stop !== undefined)
    ? [...stops].sort((a, b) => a.at - b.at)
    : undefined;
};

const parseWaveInks = (value: unknown): IWaveInks | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const stops = parseStops(value.stops);
  const light = hex(value.light);
  const unlit = hex(value.unlit);
  const body = fraction(value.body);
  return stops && light && unlit && body !== undefined
    ? { stops, light, unlit, body }
    : undefined;
};

const parseMeterInks = (value: unknown): IMeterInksRecipe | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const inks = {
    safe: hex(value.safe),
    hot: hex(value.hot),
    over: hex(value.over),
    clip: hex(value.clip),
    well: hex(value.well),
    unlit: hex(value.unlit),
  };
  return Object.values(inks).every((ink) => ink !== undefined)
    ? (inks as IMeterInksRecipe)
    : undefined;
};

export const readWaveRecipe = (
  value: unknown,
  pictures: Record<string, string> = {},
): TInstrumentRead<IWaveRecipe> => {
  if (!isRecord(value)) {
    return { ok: false, reason: 'recipe' };
  }
  const schema = checkSchema(value);
  if (schema !== undefined) {
    return { ok: false, reason: schema };
  }
  const style = WAVEFORM_STYLES.find((name) => name === value.style);
  if (style === undefined) {
    // A form drawn after this app: a newer FluidEQ wears it.
    return { ok: false, reason: 'schema' };
  }
  const dark = parseWaveInks(value.dark);
  const light = parseWaveInks(value.light);
  if (!dark || !light) {
    return { ok: false, reason: 'inks' };
  }
  const art = readWaveArt(value.art, pictures);
  const strip = readWaveStrip(value.strip, pictures);
  return {
    ok: true,
    recipe: {
      style,
      dark,
      light,
      glow: glowOf(value.glow),
      ...(art === undefined ? {} : { art }),
      ...(strip === undefined ? {} : { strip }),
    },
  };
};

export const readMeterRecipe = (
  value: unknown,
  pictures: Record<string, string> = {},
): TInstrumentRead<IMeterRecipe> => {
  if (!isRecord(value)) {
    return { ok: false, reason: 'recipe' };
  }
  const schema = checkSchema(value);
  if (schema !== undefined) {
    return { ok: false, reason: schema };
  }
  const style = METER_STYLES.find((name) => name === value.style);
  if (style === undefined) {
    return { ok: false, reason: 'schema' };
  }
  const dark = parseMeterInks(value.dark);
  const light = parseMeterInks(value.light);
  if (!dark || !light) {
    return { ok: false, reason: 'inks' };
  }
  const art = readMeterArt(value.art, pictures);
  const object = readMeterObject(value.object, pictures);
  return {
    ok: true,
    recipe: {
      style,
      dark,
      light,
      glow: glowOf(value.glow),
      ...(art === undefined ? {} : { art }),
      ...(object === undefined ? {} : { object }),
    },
  };
};
