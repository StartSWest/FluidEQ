/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A METER'S OR A WAVE'S OWN DRAWING (Ivan, 2026-12-16: "I want more different
 * meters and its indicators db and all things", then "build them all"). A
 * pack's recipe names one of the instrument's own forms and its inks
 * (`instrumentPack.ts`); its `art`, when it brings one, draws the instrument
 * its own way instead: the meter's wells, how its level rises (a bar, a
 * ladder of shaped segments, a tube, a needle dial), its dB scale printed in
 * the pack's own lettering, its peak line and its clip lamp; the wave's
 * figures across the pane. Numbers and colours only, and pictures from the
 * pack, read here; nothing a pack brings is run.
 *
 * Read forward-compatibly, as a pack's controls are: an unknown field is
 * ignored, a part this app cannot read is dropped and the instrument draws
 * its form in its inks, which is also what an app older than `art` draws.
 */

/** A colour: one for both windows, or one for a dark window and one for a light one. */
export type TArtColour = string | { dark: string; light: string };

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;
export const MAX_ART_LAYERS = 4;
export const MAX_ART_STOPS = 6;
export const MAX_SCALE_LABELS = 12;

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const numberIn = (
  value: unknown,
  min: number,
  max: number,
  fallback?: number,
): number | undefined => {
  if (value === undefined) {
    return fallback;
  }
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : undefined;
};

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

const hex = (value: unknown): string | undefined =>
  typeof value === 'string' && HEX.test(value)
    ? value.toLowerCase()
    : undefined;

export const readArtColour = (value: unknown): TArtColour | undefined => {
  const single = hex(value);
  if (single !== undefined) {
    return single;
  }
  if (!isRecord(value)) {
    return undefined;
  }
  const dark = hex(value.dark);
  const light = hex(value.light);
  return dark !== undefined && light !== undefined
    ? { dark, light }
    : undefined;
};

/** The colour for a window of this brightness. */
export const artColourFor = (colour: TArtColour, isLight: boolean) =>
  typeof colour === 'string' ? colour : colour[isLight ? 'light' : 'dark'];

/** A picture the pack brings, by name, or none. */
export const readPicture = (
  value: unknown,
  pictures: Record<string, string>,
): string | undefined =>
  typeof value === 'string' && pictures[value] !== undefined
    ? value
    : undefined;

/** A run of colours from 0 to 1, each at its place. */
export interface IArtStop {
  colour: TArtColour;
  at: number;
}

export const readArtStops = (value: unknown): IArtStop[] | undefined => {
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > MAX_ART_STOPS
  ) {
    return undefined;
  }
  const stops = value.map((stop): IArtStop | undefined => {
    if (!isRecord(stop)) {
      return undefined;
    }
    const colour = readArtColour(stop.colour);
    const at = numberIn(stop.at, 0, 1);
    return colour === undefined || at === undefined
      ? undefined
      : { colour, at };
  });
  // One unreadable stop refuses the run: a skipped one would move the rest.
  return stops.every((stop): stop is IArtStop => stop !== undefined)
    ? [...stops].sort((a, b) => a.at - b.at)
    : undefined;
};
