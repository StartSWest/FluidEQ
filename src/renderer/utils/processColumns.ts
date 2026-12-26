/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Processes list's columns as the hand sized them (Ivan, 2026-12-25: "add
 * column resizes to those processes and add horizontal scroll").
 *
 * As the Library's details table: a drag changes its own column and nothing
 * else, and a table grown past its box scrolls sideways. A column nobody has
 * sized keeps its own width, the room of the widest figure it can show, and
 * the name takes what is left; so the first drag keeps the name at the width
 * it stands at too, or it would give way and the line would not follow the
 * hand.
 */
export const PROCESS_COLUMNS = [
  'who',
  'pid',
  'memory',
  'cpu',
  'gpu',
  'gpuMemory',
  'io',
] as const;
export type TProcessColumn = (typeof PROCESS_COLUMNS)[number];
export type TProcessColumnWidths = Readonly<
  Partial<Record<TProcessColumn, number>>
>;

/** The least the name is left: every one of them can be read in it. */
export const LEAST_NAME_WIDTH = 220;
/** Wider than anybody reads a column, and what a stored width may say. */
export const MOST_COLUMN_WIDTH = 1200;

/** A column as it stands when a drag begins. */
export interface IColumnDrag {
  column: TProcessColumn;
  width: number;
  /** What nothing in it is cut at. */
  least: number;
  /** Where the name stands, which the drag keeps it at. */
  nameWidth: number;
  before: TProcessColumnWidths;
}

/**
 * The widths once the line has moved `delta` pixels from where it was taken.
 * As they are, to the part of a pixel: half of one off the name's put the last
 * word of a sentence on a line of its own, and every row under it lower.
 */
export const widthsAfterDrag = (
  { column, width, least, nameWidth, before }: IColumnDrag,
  delta: number,
): TProcessColumnWidths => ({
  ...before,
  who: before.who ?? nameWidth,
  [column]: Math.min(MOST_COLUMN_WIDTH, Math.max(least, width + delta)),
});

/** One column back at its own width, the others as they are. */
export const widthsWithout = (
  widths: TProcessColumnWidths,
  column: TProcessColumn,
): TProcessColumnWidths => {
  const { [column]: _own, ...others } = widths;
  return others;
};

const STORAGE_KEY = 'fluideq.processes.columnWidths';

export const readColumnWidths = (): TProcessColumnWidths => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (typeof stored !== 'object' || stored === null) {
      return {};
    }
    const said = new Map<string, unknown>(Object.entries(stored));
    return Object.fromEntries(
      PROCESS_COLUMNS.flatMap((column) => {
        const width = said.get(column);
        return typeof width === 'number' &&
          width >= 0 &&
          width <= MOST_COLUMN_WIDTH
          ? [[column, width]]
          : [];
      }),
    );
  } catch {
    return {};
  }
};

export const keepColumnWidths = (widths: TProcessColumnWidths): void => {
  try {
    if (Object.keys(widths).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(widths));
    }
  } catch {
    // Storage refused: the widths last as long as the list is open.
  }
};
