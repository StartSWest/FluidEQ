/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Each drawing stands once in the picker and in the arrows' walk: a window
 * theme brings the graph style that is also sold alone, and an account with
 * both had every picture twice (seen 2026-12-22 as 108 under Analysis).
 */

import { onePerDrawing, type IDrawnStyle } from 'renderer/utils/drawnStyles';
import { buildStyleRows } from 'renderer/graph/lookPickerRows';
import { stylePlaces } from 'renderer/graph/lookPickerFilter';
import { getSelectableLooks } from 'renderer/utils/graphStyle';

const style = (id: string, source: string): IDrawnStyle => ({
  lookId: `store-look:${id}`,
  name: id,
  pack: { source } as IDrawnStyle['pack'],
});
const chips = style('graph-card-table', 'chips');
const chipsOfTheme = style('card-table', 'chips');
const notes = style('graph-cork-board', 'notes');

describe('one row for each drawing', () => {
  it('keeps the first of two with the same drawing', () => {
    expect(
      onePerDrawing([chips, chipsOfTheme, notes], 'analyzer-auto'),
    ).toEqual([chips, notes]);
  });

  it('keeps the one that is on, so it is marked and walked from', () => {
    expect(
      onePerDrawing([chips, chipsOfTheme, notes], chipsOfTheme.lookId),
    ).toEqual([chipsOfTheme, notes]);
  });
});

describe('the picker’s Illustrated', () => {
  const t = (key: string) => key;
  const looks = getSelectableLooks([], 'auto', [], [], [], undefined, [chips]);
  const rows = buildStyleRows(looks, t as never, new Set([chips.lookId]));

  it('holds the styles with a drawing, after Animated', () => {
    const places = stylePlaces(rows);
    expect(places[places.length - 1]).toBe('illustrated');
    expect(places).toContain('scenes');
    const row = rows.find((each) => each.id === chips.lookId);
    expect(row?.family).toBe('illustrated');
    // FluidEQ's, not one the member made.
    expect(row?.yours).toBe(false);
  });

  it('takes them out of Analysis, where the app’s own stay', () => {
    const analysis = rows.filter((row) => row.family === 'analysis');
    expect(analysis.length).toBeGreaterThan(0);
    expect(analysis.some((row) => row.id === chips.lookId)).toBe(false);
  });

  it('files a look nobody drew where its form says (the control)', () => {
    const plain = buildStyleRows(looks, t as never);
    expect(plain.some((row) => row.family === 'illustrated')).toBe(false);
  });
});
