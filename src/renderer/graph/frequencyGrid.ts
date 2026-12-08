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
 */
export interface IFrequencyGrid {
  /** The 1-2-5 steps, the stronger lines. */
  major: number[];
  /** Every other step of each decade, the fainter lines. */
  minor: number[];
}

export interface IFrequencyStep {
  hz: number;
  /** The multiple of its decade, 1 to 9. */
  step: number;
}

export const isOneTwoFive = (step: number) =>
  step === 1 || step === 2 || step === 5;

/** Every step of every decade strictly inside `[low, high]`. */
export const decadeSteps = (low: number, high: number): IFrequencyStep[] => {
  const steps: IFrequencyStep[] = [];
  for (
    let decade = 10 ** Math.floor(Math.log10(low));
    decade < high;
    decade *= 10
  ) {
    for (let step = 1; step <= 9; step += 1) {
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
// and a list rebuilt each render re-ruled the whole plot on every render.
const grids = new Map<string, IFrequencyGrid>();

export const frequencyGridFor = (low: number, high: number): IFrequencyGrid => {
  const key = `${low}-${high}`;
  const known = grids.get(key);
  if (known) {
    return known;
  }
  const steps = decadeSteps(low, high);
  const grid = {
    major: steps.filter(({ step }) => isOneTwoFive(step)).map(({ hz }) => hz),
    minor: steps.filter(({ step }) => !isOneTwoFive(step)).map(({ hz }) => hz),
  };
  grids.set(key, grid);
  return grid;
};
