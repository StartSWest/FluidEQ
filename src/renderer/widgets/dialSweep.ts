/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

export interface IDialSweep {
  /** Where a value stands along the sweep, 0 to 1. */
  toPosition: (value: number) => number;
  /** The value at a place along it. */
  toValue: (position: number) => number;
}

/**
 * How a dial's range lies along its sweep, decided by the range itself
 * (`dialGesture.ts` says why): by ratio where it stays above zero, so equal
 * travel is an equal proportion, and evenly where it does not.
 */
export const isProportionalRange = (min: number) => min > 0;

export const dialSweep = (min: number, max: number): IDialSweep => {
  const within = (value: number) => Math.min(max, Math.max(min, value));
  if (isProportionalRange(min)) {
    const ratio = max / min;
    return {
      toPosition: (value) => Math.log(within(value) / min) / Math.log(ratio),
      toValue: (position) => min * ratio ** position,
    };
  }
  return {
    toPosition: (value) => (within(value) - min) / (max - min),
    toValue: (position) => min + position * (max - min),
  };
};
