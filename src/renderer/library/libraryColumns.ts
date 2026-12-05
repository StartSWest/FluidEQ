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
 * The details table's columns (the "A + C" design, Ivan 2026-11-14): `#` and
 * Title always, then the ones the reader chose from the header's chooser —
 * Artist, Album, Format, Plays and Time to begin with, as the mockup draws
 * them, Year and Genre on offer — remembered between sessions.
 */

import { useCallback, useSyncExternalStore } from 'react';
import type { TLibrarySort } from '../../common/library/types';

export const OPTIONAL_COLUMNS = [
  'artist',
  'album',
  'sound',
  'year',
  'genre',
  'format',
  'plays',
  'time',
] as const;

export type TLibraryColumn = (typeof OPTIONAL_COLUMNS)[number];

/** What a fresh table shows: the mockup's columns. */
const DEFAULT_COLUMNS: readonly TLibraryColumn[] = [
  'artist',
  'album',
  'sound',
  'format',
  'plays',
  'time',
];

export const COLUMN_LABEL_KEYS = {
  artist: 'library.column.artist',
  album: 'library.column.album',
  sound: 'library.column.sound',
  year: 'library.column.year',
  genre: 'library.column.genre',
  format: 'library.column.format',
  plays: 'library.column.plays',
  time: 'library.column.length',
} as const;

/** The order a header press asks for; a column without one is a label. */
export const COLUMN_SORTS: Partial<Record<TLibraryColumn, TLibrarySort>> = {
  artist: 'artist',
  album: 'album',
  year: 'year',
  plays: 'plays',
  time: 'length',
};

/** Numbers line up on their right edge, as a reader compares them. */
export const NUMERIC_COLUMNS: ReadonlySet<TLibraryColumn> = new Set([
  'year',
  'plays',
  'time',
]);

/**
 * Each column's track, as shares of the table the way the mockup's table
 * lays them out at full width — Title a quarter, Artist and Album a fifth
 * each, Format, Plays and Time the rest — with floors under the narrow ones.
 * The floors are their headings in every language, measured in the window
 * (11px bold capitals): Time's longest is Italian's DURATA at 51px, Year's
 * French's ANNÉE at 43, Format's FORMATO at 61, each with the sort arrow
 * and the cell's padding (4px before a number, 12 after). Plays runs to
 * 119px in Russian; it takes a floor that holds the shorter languages, and
 * a narrow table cuts the longest with an ellipsis, the whole word on its
 * tooltip, as a file manager's headings do.
 */
const TRACK_FLOORS: Record<TLibraryColumn, number> = {
  artist: 0,
  album: 0,
  sound: 0,
  year: 72,
  genre: 0,
  format: 80,
  plays: 84,
  time: 80,
};

/** A column whose width the reader can drag: Title and every chosen one. */
export type TSizedColumn = 'title' | TLibraryColumn;

/**
 * Each column's width in pixels, as the reader dragged it. Empty is the
 * design's table, laid out by shares; once any line has been dragged every
 * column has a width of its own (`libraryColumnWidths.ts`).
 */
export type TColumnWidths = Readonly<Partial<Record<TSizedColumn, number>>>;

/** The design's shares of the table, while nothing has been dragged. */
export const DEFAULT_SHARES: Readonly<Record<TSizedColumn, number>> = {
  title: 2.5,
  artist: 1.8,
  album: 2,
  sound: 1.4,
  year: 0.8,
  genre: 1.2,
  format: 1.6,
  plays: 1,
  time: 0.8,
};

const track = (floor: number, share: number) =>
  `minmax(${floor === 0 ? '0' : `${floor}px`}, ${share}fr)`;

/** `#` and the chooser, either side of the sized columns. */
const NUMBER_WIDTH = 44;
const CHOOSER_WIDTH = 34;

/**
 * A column's width before the reader gave it one: the design's share of a
 * table about 1100px wide, which is the Library at a 1366 window. Only met
 * by a column shown after the widths were dragged.
 */
export const DEFAULT_WIDTHS: Readonly<Record<TSizedColumn, number>> = {
  title: 240,
  artist: 170,
  album: 180,
  sound: 130,
  year: 72,
  genre: 120,
  format: 120,
  plays: 90,
  time: 80,
};

export const hasColumnWidths = (widths: TColumnWidths): boolean =>
  Object.keys(widths).length > 0;

/** A sized column's width: the dragged one, or its default. */
export const widthOf = (widths: TColumnWidths, column: TSizedColumn) =>
  widths[column] ?? DEFAULT_WIDTHS[column];

/**
 * `#`, Title, the chosen columns in their fixed order, the chooser.
 *
 * Undragged, the design's shares fill the table exactly. Dragged, every
 * column is the width it was given and the table is as wide as their sum,
 * scrolling sideways where the window is narrower (Ivan, 2026-12-05: a
 * resize that cannot go past the window's edge is no resize at all). The
 * last column also takes whatever the window has over that sum, so a wide
 * window never shows a hole before the chooser.
 */
export const columnTemplate = (
  columns: readonly TLibraryColumn[],
  widths: TColumnWidths = {},
): string => {
  if (!hasColumnWidths(widths)) {
    return [
      `${NUMBER_WIDTH}px`,
      track(0, DEFAULT_SHARES.title),
      ...columns.map((column) =>
        track(TRACK_FLOORS[column], DEFAULT_SHARES[column]),
      ),
      `${CHOOSER_WIDTH}px`,
    ].join(' ');
  }
  const sized: readonly TSizedColumn[] = ['title', ...columns];
  return [
    `${NUMBER_WIDTH}px`,
    ...sized.map((column, at) =>
      at === sized.length - 1
        ? `minmax(${widthOf(widths, column)}px, 1fr)`
        : `${widthOf(widths, column)}px`,
    ),
    `${CHOOSER_WIDTH}px`,
  ].join(' ');
};

/** The least a dragged table is wide: every track at its own width. */
export const columnTableWidth = (
  columns: readonly TLibraryColumn[],
  widths: TColumnWidths,
): number =>
  NUMBER_WIDTH +
  widthOf(widths, 'title') +
  columns.reduce((sum, column) => sum + widthOf(widths, column), 0) +
  CHOOSER_WIDTH;

/** A sized column's part of the sized columns shown, 0 to 100: its line's
 * position for a screen reader. */
export const columnPercent = (
  columns: readonly TLibraryColumn[],
  widths: TColumnWidths,
  column: TSizedColumn,
): number => {
  const sizeOf = (name: TSizedColumn) =>
    hasColumnWidths(widths) ? widthOf(widths, name) : DEFAULT_SHARES[name];
  const total = columns.reduce(
    (sum, name) => sum + sizeOf(name),
    sizeOf('title'),
  );
  return total > 0 ? (sizeOf(column) * 100) / total : 0;
};

/** The least a column can be read in, for deciding what fits. */
export const MIN_WIDTHS: Record<TLibraryColumn, number> = {
  artist: 120,
  album: 120,
  sound: 110,
  year: 72,
  genre: 100,
  format: 80,
  plays: 84,
  time: 80,
};

/** `#`, a title that can still be read, and the chooser. */
const FIXED_WIDTH = 44 + 180 + 34;

/** Which chosen column steps aside first on a narrow table. Time never. */
const STEP_ASIDE: readonly TLibraryColumn[] = [
  'genre',
  'year',
  'sound',
  'plays',
  'format',
  'album',
  'artist',
];

/**
 * The chosen columns a table this wide can show: the least needed step aside
 * one at a time until the rest fit, rather than every column squeezed to two
 * letters. They come back when there is room; the choice itself is kept.
 * Nothing is taken away before the table has been measured. Only the
 * design's table steps columns aside: one whose widths were dragged shows
 * every chosen column and scrolls instead.
 */
export const fitColumns = (
  columns: readonly TLibraryColumn[],
  width: number,
): readonly TLibraryColumn[] => {
  if (width <= 0) {
    return columns;
  }
  const neededFor = (shown: readonly TLibraryColumn[]) =>
    FIXED_WIDTH + shown.reduce((sum, name) => sum + MIN_WIDTHS[name], 0);
  return STEP_ASIDE.reduce<readonly TLibraryColumn[]>(
    (shown, column) =>
      neededFor(shown) <= width
        ? shown
        : shown.filter((name) => name !== column),
    columns,
  );
};

const STORAGE_KEY = 'fluideq.library.columns';

const read = (): readonly TLibraryColumn[] => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? 'null',
    );
    if (!Array.isArray(stored)) {
      return DEFAULT_COLUMNS;
    }
    // Known names only, in the table's own order: a value an older or newer
    // build wrote can neither add a column nothing draws nor reorder them.
    return OPTIONAL_COLUMNS.filter((column) => stored.includes(column));
  } catch {
    return DEFAULT_COLUMNS;
  }
};

let columns = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * The columns every details table shows, and a way to show or hide one. One
 * choice for the whole Library: a column chosen on Songs is there when an
 * album opens, as it is in a file manager.
 */
export const useLibraryColumns = (): {
  columns: readonly TLibraryColumn[];
  toggleColumn: (column: TLibraryColumn) => void;
} => {
  const shown = useSyncExternalStore(
    subscribe,
    () => columns,
    () => DEFAULT_COLUMNS,
  );
  const toggleColumn = useCallback((column: TLibraryColumn) => {
    columns = OPTIONAL_COLUMNS.filter((name) =>
      name === column ? !columns.includes(name) : columns.includes(name),
    );
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(columns));
    } catch {
      // Storage refused: the choice lasts as long as the window.
    }
    listeners.forEach((listener) => listener());
  }, []);
  return { columns: shown, toggleColumn };
};

/**
 * The file's format as its badge says it: the extension, in capitals —
 * FLAC, MP3, M4A. The codec name the tags carry is longer and less familiar
 * ("MPEG 1 Layer 3"); it is in the Details pane.
 */
export const formatOf = (filePath: string): string => {
  const name = filePath.split(/[\\/]/).pop() ?? '';
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1).toUpperCase() : '';
};
