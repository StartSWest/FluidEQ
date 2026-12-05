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
 * A drag on a column's trailing line changes that column and nothing else:
 * the columns after it move along, and a table grown past the window
 * scrolls sideways (Ivan, 2026-12-05: "if we dont allow horz scroller no
 * case"). The first version traded the width with the next column so the
 * table always fitted the window, and a column could never be made wider
 * than its neighbour could give.
 *
 * Widths are pixels. Nothing dragged yet is the design's table, laid out
 * by shares (`columnTemplate`); the first drag gives every column on screen
 * the width it has there, so nothing jumps.
 */

import { useSyncExternalStore } from 'react';
import {
  MIN_WIDTHS,
  OPTIONAL_COLUMNS,
  widthOf,
  type TColumnWidths,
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
export const columnFloor = (column: TSizedColumn): number =>
  column === 'title' ? 120 : MIN_WIDTHS[column];

/**
 * The widths after the line behind `measured[index]` moved `delta` pixels.
 *
 * Only that column changes, never under its floor. Every other column on
 * screen keeps the width it stands at, except the last: it also fills the
 * window's spare room, so it keeps the width it was given (or, the first
 * time, no more than its default) and gives that spare room back before the
 * table grows past the window. Columns not on screen keep theirs.
 */
export const widthsAfterDrag = (
  measured: readonly IMeasuredColumn[],
  index: number,
  delta: number,
  widths: TColumnWidths,
): TColumnWidths => {
  const dragged = measured[index];
  if (dragged === undefined) {
    return widths;
  }
  const last = measured.length - 1;
  const next: Partial<Record<TSizedColumn, number>> = { ...widths };
  measured.forEach((entry, at) => {
    const standing =
      at === last && at !== index
        ? Math.min(entry.width, widthOf(widths, entry.column))
        : entry.width;
    next[entry.column] = Math.round(standing);
  });
  next[dragged.column] = Math.round(
    Math.max(dragged.width + delta, columnFloor(dragged.column)),
  );
  return next;
};

const STORAGE_KEY = 'fluideq.library.columnWidths';
const NO_WIDTHS: TColumnWidths = {};

/**
 * Stored as `{ px: { title: 240, ... } }`. The first version stored bare
 * shares under the same key, and a share read as pixels is a two-pixel
 * column: anything without `px` is the design's table.
 */
const read = (): TColumnWidths => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (typeof stored !== 'object' || stored === null || !('px' in stored)) {
      return NO_WIDTHS;
    }
    const { px } = stored;
    if (typeof px !== 'object' || px === null) {
      return NO_WIDTHS;
    }
    // Known columns at a width they can be read in: anything else would
    // reach the stylesheet as a track the grid cannot lay out.
    const kept: Partial<Record<TSizedColumn, number>> = {};
    Object.entries(px).forEach(([name, value]) => {
      if (
        isSizedColumn(name) &&
        typeof value === 'number' &&
        Number.isFinite(value)
      ) {
        kept[name] = Math.max(Math.round(value), columnFloor(name));
      }
    });
    return kept;
  } catch {
    return NO_WIDTHS;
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

/** The widths every details table is drawn with right now. */
export const columnWidths = (): TColumnWidths => current;

/** Draw the tables with these widths: each step of a drag. */
export const showColumnWidths = (widths: TColumnWidths): void => {
  current = widths;
  listeners.forEach((listener) => listener());
};

/** Remember what is shown: the end of a drag, never each step of it. */
export const keepColumnWidths = (): void => {
  try {
    if (Object.keys(current).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ px: current }));
    }
  } catch {
    // Storage refused: the widths last as long as the window.
  }
};

/** Back to the design's table, which fits the window again. */
export const resetColumnWidths = (): void => {
  showColumnWidths(NO_WIDTHS);
  keepColumnWidths();
};

/** Read again from storage, as a new window would. */
export const reloadColumnWidthsForTesting = (): void => {
  current = read();
};

/** One set of widths for the whole Library, like the choice of columns. */
export const useLibraryColumnWidths = (): TColumnWidths =>
  useSyncExternalStore(subscribe, columnWidths, () => NO_WIDTHS);
