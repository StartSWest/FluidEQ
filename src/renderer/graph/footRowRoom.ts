/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  FOOT_ROW_REACH,
  SIDE_LABEL_INSET,
  type IFrequencyLabelRoom,
} from './graphPaper';

/** A side scale as it is drawn: its ticks, where each lands, how it reads. */
export interface ISideScale {
  values: readonly number[];
  scale: (value: number) => number | undefined;
  format: (value: number) => string;
}

/**
 * How far in from its edge a side scale's figures reach: the inset they start
 * at and the widest of them, of those whose tick `onRow` keeps. A scale not
 * drawn takes the inset alone.
 */
export const sideFiguresReach = (
  side: ISideScale | undefined,
  measure: (text: string) => number,
  onRow: (y: number) => boolean = () => true,
): number => {
  if (!side) {
    return SIDE_LABEL_INSET;
  }
  const widest = Math.max(
    0,
    ...side.values
      .filter((value) => onRow(Number(side.scale(value))))
      .map((value) => measure(side.format(value))),
  );
  return SIDE_LABEL_INSET + widest;
};

/**
 * The room the frequency names have on the plot's foot. Each side scale's
 * lowest figures stand on that row, on the names' baseline
 * (`_graphThemeChart.scss`), and the names keep clear of whichever of them
 * are drawn there, by their widths in the font on screen.
 *
 * The graph and the Studio's stage both lay their names by it, so a corner
 * the graph gives to "−20 dB" is the stage's too: the stage used to place its
 * names by a fixed forty pixels at each end while its side scales stood
 * outside the plot, and the two disagreed about which names fit.
 */
export const footRowRoom = ({
  floor,
  sides,
  nameFormat,
  measure,
}: {
  /** The plot's foot, in the scales' own pixels. */
  floor: number;
  /** The left and the right scale, or undefined where none is drawn. */
  sides: readonly [ISideScale | undefined, ISideScale | undefined];
  nameFormat: (hz: number) => string;
  measure: (text: string) => number;
}): IFrequencyLabelRoom => {
  const onFootRow = (y: number) => Math.abs(floor - y) < FOOT_ROW_REACH;
  return {
    nameWidth: (hz) => measure(nameFormat(hz)),
    reserved: [
      sideFiguresReach(sides[0], measure, onFootRow),
      sideFiguresReach(sides[1], measure, onFootRow),
    ],
  };
};
