/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * The details table's column widths as the reader dragged them (Ivan,
 * 2026-12-04: "add resize on columns in the lib").
 *
 * The table never scrolls sideways, so a drag on the line between two
 * columns moves that line and nothing else: one column takes what the other
 * gives. What is kept is each column's SHARE of the table, in the same unit
 * the design's own tracks use, never pixels — a width in pixels left a hole
 * beside the chooser on a wider window and pushed Time out of a narrower
 * one.
 */

import { useSyncExternalStore } from 'react';
import {
  DEFAULT_SHARES,
  MIN_WIDTHS,
  OPTIONAL_COLUMNS,
  type TColumnShares,
  type TSizedColumn,
} from './libraryColumns';

const SIZED_COLUMNS: readonly TSizedColumn[] = ['title', ...OPTIONAL_COLUMNS];

export const isSizedColumn = (name: unknown): name is TSizedColumn =>
  typeof name === 'string' && SIZED_COLUMNS.some((column) => column === name);

/** A column as it stands on screen when a drag begins. */
export interface IMeasuredColumn {
  column: TSizedColumn;
  width: number;
}

/** The least a drag leaves a column: what it can still be read in. */
const floorOf = (column: TSizedColumn): number =>
  column === 'title' ? 120 : MIN_WIDTHS[column];

const shareOf = (shares: TColumnShares, column: TSizedColumn): number =>
  shares[column] ?? DEFAULT_SHARES[column];

/**
 * The shares after the line behind `measured[index]` moved `delta` pixels:
 * that column and the next trade the distance, neither going under its
 * floor (or under where it already stood, on a table too narrow for the
 * floors). Every measured column is then written as its share of the same
 * total they held before, so the columns not on screen keep their
 * proportion to these.
 */
export const sharesAfterDrag = (
  measured: readonly IMeasuredColumn[],
  index: number,
  delta: number,
  shares: TColumnShares,
): TColumnShares => {
  const dragged = measured[index];
  const neighbour = measured[index + 1];
  if (dragged === undefined || neighbour === undefined) {
    return shares;
  }
  const pair = dragged.width + neighbour.width;
  const least = Math.min(floorOf(dragged.column), dragged.width);
  const most = pair - Math.min(floorOf(neighbour.column), neighbour.width);
  const width = Math.min(Math.max(dragged.width + delta, least), most);
  const widths = measured.map((entry, at) => {
    if (at === index) {
      return width;
    }
    return at === index + 1 ? pair - width : entry.width;
  });
  const pixels = widths.reduce((sum, value) => sum + value, 0);
  if (pixels <= 0) {
    return shares;
  }
  const total = measured.reduce(
    (sum, entry) => sum + shareOf(shares, entry.column),
    0,
  );
  const next: Partial<Record<TSizedColumn, number>> = { ...shares };
  measured.forEach((entry, at) => {
    next[entry.column] =
      Math.round(((widths[at] ?? 0) * total * 10000) / pixels) / 10000;
  });
  return next;
};

const STORAGE_KEY = 'fluideq.library.columnWidths';
const NO_SHARES: TColumnShares = {};

const read = (): TColumnShares => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (typeof stored !== 'object' || stored === null) {
      return NO_SHARES;
    }
    // Known columns with a real, positive share only: anything else would
    // reach the stylesheet as a track the grid cannot lay out.
    const kept: Partial<Record<TSizedColumn, number>> = {};
    Object.entries(stored).forEach(([name, value]) => {
      if (
        isSizedColumn(name) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value > 0
      ) {
        kept[name] = value;
      }
    });
    return kept;
  } catch {
    return NO_SHARES;
  }
};

let current = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The shares every details table is drawn with right now. */
export const columnShares = (): TColumnShares => current;

/** Draw the tables with these shares: each step of a drag. */
export const showColumnShares = (shares: TColumnShares): void => {
  current = shares;
  listeners.forEach((listener) => listener());
};

/** Remember what is shown: the end of a drag, never each step of it. */
export const keepColumnShares = (): void => {
  try {
    if (Object.keys(current).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    }
  } catch {
    // Storage refused: the widths last as long as the window.
  }
};

/** Back to the design's widths. */
export const resetColumnShares = (): void => {
  showColumnShares(NO_SHARES);
  keepColumnShares();
};

/** One set of widths for the whole Library, like the choice of columns. */
export const useLibraryColumnShares = (): TColumnShares =>
  useSyncExternalStore(subscribe, columnShares, () => NO_SHARES);
