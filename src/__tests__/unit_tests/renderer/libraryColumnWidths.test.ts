/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A drag on a column's line widens or narrows that column alone, and the
 * table scrolls sideways when it outgrows the window (Ivan, 2026-12-05: "if
 * we dont allow horz scroller no case on lib list"). The first version
 * traded the width with the next column, so no column could ever be made
 * wider than its neighbour could give up.
 */

import {
  columnTableWidth,
  columnTemplate,
} from 'renderer/library/libraryColumns';
import {
  columnWidths,
  keepColumnWidths,
  reloadColumnWidthsForTesting,
  resetColumnWidths,
  showColumnWidths,
  widthsAfterDrag,
  type IMeasuredColumn,
} from 'renderer/library/libraryColumnWidths';

const KEY = 'fluideq.library.columnWidths';

/** Title, Artist and Time as the design lays them out on a 900px table. */
const DESIGN: readonly IMeasuredColumn[] = [
  { column: 'title', width: 400 },
  { column: 'artist', width: 288 },
  { column: 'time', width: 134 },
];

afterEach(() => {
  window.localStorage.removeItem(KEY);
  reloadColumnWidthsForTesting();
});

describe('a drag on a column line', () => {
  it('widens that column alone, past what its neighbour could give', () => {
    const after = widthsAfterDrag(DESIGN, 0, 500, {});
    expect(after).toEqual({ title: 900, artist: 288, time: 80 });
  });

  it('narrows that column alone, never under what it can be read in', () => {
    expect(widthsAfterDrag(DESIGN, 1, -60, {}).artist).toBe(228);
    expect(widthsAfterDrag(DESIGN, 1, -1000, {}).artist).toBe(120);
    expect(widthsAfterDrag(DESIGN, 0, -1000, {}).title).toBe(120);
  });

  it('lets the last column give back the window’s spare room first', () => {
    // Time stood 134px wide only because it filled the window: it keeps no
    // more than its own width, so widening Artist uses that room before the
    // table grows past the window.
    expect(widthsAfterDrag(DESIGN, 1, 40, {}).time).toBe(80);
    expect(widthsAfterDrag(DESIGN, 1, 40, { time: 110 }).time).toBe(110);
  });

  it('control: the last column dragged itself takes the width it shows', () => {
    expect(widthsAfterDrag(DESIGN, 2, 300, {}).time).toBe(434);
  });

  it('keeps the width of a column not on screen', () => {
    expect(widthsAfterDrag(DESIGN, 0, 10, { album: 222 }).album).toBe(222);
  });
});

describe('the table once a line was dragged', () => {
  it('lays every column out at its own width, the last also filling', () => {
    expect(
      columnTemplate(['artist', 'time'], { title: 900, artist: 288, time: 80 }),
    ).toBe('44px 900px 288px minmax(80px, 1fr) 34px');
    expect(
      columnTableWidth(['artist', 'time'], {
        title: 900,
        artist: 288,
        time: 80,
      }),
    ).toBe(44 + 900 + 288 + 80 + 34);
  });

  it('control: nothing dragged is the design’s table, which fits the window', () => {
    expect(columnTemplate(['time'], {})).toBe(
      '44px minmax(0, 2.5fr) minmax(80px, 0.8fr) 34px',
    );
  });

  it('gives a column shown after the drag its default width', () => {
    expect(columnTemplate(['album', 'time'], { title: 300, time: 90 })).toBe(
      '44px 300px 180px minmax(90px, 1fr) 34px',
    );
  });
});

describe('the widths kept between sessions', () => {
  it('comes back as dragged', () => {
    showColumnWidths({ title: 512, artist: 200 });
    keepColumnWidths();
    reloadColumnWidthsForTesting();
    expect(columnWidths()).toEqual({ title: 512, artist: 200 });
  });

  it('reads the first version’s shares as nothing dragged, not as pixels', () => {
    window.localStorage.setItem(KEY, JSON.stringify({ title: 2.5, time: 0.8 }));
    reloadColumnWidthsForTesting();
    expect(columnWidths()).toEqual({});
  });

  it('never reads a column narrower than it can be read in', () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ px: { title: 3, time: 'wide', nope: 400 } }),
    );
    reloadColumnWidthsForTesting();
    expect(columnWidths()).toEqual({ title: 120 });
  });

  it('forgets every width on reset, and the table fits the window again', () => {
    showColumnWidths({ title: 512 });
    keepColumnWidths();
    resetColumnWidths();
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(columnWidths()).toEqual({});
  });
});
