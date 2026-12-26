/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/** A number said with its spread: the middle one, the least and the most. */
export interface ISpread {
  middle: number;
  least: number;
  most: number;
}

export const spreadOf = (values: readonly number[]): ISpread => {
  const inOrder = [...values].sort((a, b) => a - b);
  const half = Math.floor(inOrder.length / 2);
  return {
    middle:
      inOrder.length % 2 === 1
        ? inOrder[half]
        : (inOrder[half - 1] + inOrder[half]) / 2,
    least: inOrder[0],
    most: inOrder[inOrder.length - 1],
  };
};

const short = (value: number) =>
  Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(1);

export const said = ({ middle, least, most }: ISpread): string =>
  `${short(middle)} (${short(least)}-${short(most)})`;
