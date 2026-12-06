/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * THE FREQUENCY AXIS AS A PRO ANALYSER DRAWS IT (Ivan, 2026-11-16: "we need
 * to show the frequencies and the distances between them, so it is like the
 * pro ones"). A line at every step of every decade the plot shows — 20, 30
 * … 90, 100, 200 … 900, 1k … — so the log spacing can be seen, the 1-2-5
 * steps a shade stronger, and names on a readable set of them. Built from
 * the range on screen, never a fixed list: the plot spans 10 Hz to 20 kHz now
 * and may be given another span (`graphFrequencyRange`). The plot's own two
 * edges are its border, and draw no line.
 *
 * A graph scene's plot can look as close as one octave
 * (`graphSceneZoom.ts`), where a decade's steps alone left one line or none:
 * from 1.06 to 3.73 kHz they were 2k and 3k, from 1 to 2 kHz nothing at all.
 * A narrow span is ruled between the steps too, at halves and then at tenths
 * (`fineness`), so the grid still measures what the scene draws under it.
 */
export interface IFrequencyGrid {
  /** The stronger lines: the 1-2-5 steps, or every whole step when ruled finer. */
  major: number[];
  /** The fainter lines between them. */
  minor: number[];
}

export interface IFrequencyStep {
  hz: number;
  /** The multiple of its decade: 1 to 9, or between them when ruled finer. */
  step: number;
}

/** How many lines each step of a decade is ruled into. */
export type TFineness = 1 | 2 | 10;

// By how much of a decade the span covers, so the same span is always ruled
// the same way. Under 30x (five octaves) the halves stand between the steps,
// the 50s from 100 to 1k; under 6x (two and a half), the tenths. The standard
// spans are all wider than 700x, so the graph's own grid never changes.
const HALVES_UNDER = 30;
const TENTHS_UNDER = 6;

export const finenessFor = (low: number, high: number): TFineness => {
  const ratio = high / low;
  if (ratio < TENTHS_UNDER) {
    return 10;
  }
  return ratio < HALVES_UNDER ? 2 : 1;
};

export const isOneTwoFive = (step: number) =>
  step === 1 || step === 2 || step === 5;

export const isWholeStep = (step: number) => Number.isInteger(step);

/** Every step of every decade strictly inside `[low, high]`, `fineness` to a step. */
export const decadeSteps = (
  low: number,
  high: number,
  fineness: TFineness = 1,
): IFrequencyStep[] => {
  const steps: IFrequencyStep[] = [];
  for (
    let decade = 10 ** Math.floor(Math.log10(low));
    decade < high;
    decade *= 10
  ) {
    for (let part = fineness; part < 10 * fineness; part += 1) {
      const step = part / fineness;
      // Rounded, or 3 × 10^-x arithmetic leaves 30.000000000000004.
      const hz = Math.round(step * decade * 1e6) / 1e6;
      if (hz > low && hz < high) {
        steps.push({ hz, step });
      }
    }
  }
  return steps;
};

// One grid per span: the rules list their ticks in an effect's dependencies,
// and a list rebuilt each render re-ruled the whole plot on every render. Held
// to the few spans on screen at once, because a zooming graph scene asks for a
// new span at every turn of the wheel, and a map of all of them only grew.
const KEPT_GRIDS = 12;
const grids = new Map<string, IFrequencyGrid>();

const ruled = (low: number, high: number): IFrequencyGrid => {
  const fineness = finenessFor(low, high);
  const steps = decadeSteps(low, high, fineness);
  const isMajor =
    fineness === 1
      ? ({ step }: IFrequencyStep) => isOneTwoFive(step)
      : ({ step }: IFrequencyStep) => isWholeStep(step);
  return {
    major: steps.filter(isMajor).map(({ hz }) => hz),
    minor: steps.filter((step) => !isMajor(step)).map(({ hz }) => hz),
  };
};

export const frequencyGridFor = (low: number, high: number): IFrequencyGrid => {
  const key = `${low}-${high}`;
  const known = grids.get(key);
  if (known) {
    // Newest last, so the oldest is the one let go.
    grids.delete(key);
    grids.set(key, known);
    return known;
  }
  const grid = ruled(low, high);
  grids.set(key, grid);
  if (grids.size > KEPT_GRIDS) {
    const oldest = grids.keys().next();
    if (!oldest.done) {
      grids.delete(oldest.value);
    }
  }
  return grid;
};
