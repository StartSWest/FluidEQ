/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What is written on a piece of the accent (the NEW beside What's new) is
 * written in the floor's colour, `--surface-base`. In a theme's panel the
 * accent is solved on the panel's ground (`wornSheet.ts`), so the floor has to
 * be the panel's too: with the sheet's, NEW stood at 2.8:1 in Cork board, pale
 * card on brown cork.
 */

import { hexLuminance } from 'common/lookPackWords';
import { themeSheetCss } from 'renderer/store/wornSheet';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const ZONES = ['title', 'centre', 'list', 'bar', 'side', 'card', 'player'];
const CORK = '#a67b41';
const CARD = '#f7efdb';

describe('the floor of a theme’s panel', () => {
  it('is the panel’s wherever the accent is solved on it', () => {
    const solved = styleRules(compileStylesheet('SheetPanels.scss')).filter(
      ({ declarations }) =>
        declarations.get('--accent-light')?.includes('--panel-'),
    );
    expect(solved.length).toBeGreaterThanOrEqual(ZONES.length);
    const zones = solved.map(({ declarations }) => {
      const zone = /--panel-([a-z]+)-accent-from/.exec(
        declarations.get('--accent-light') ?? '',
      )?.[1];
      expect(declarations.get('--surface-base')).toBe(
        `var(--panel-${zone}-ground, var(--sheet-ground))`,
      );
      return zone;
    });
    expect([...new Set(zones)].sort()).toEqual([...ZONES].sort());
  });

  it('reads on the accent of that panel, and the sheet’s would not', () => {
    const css = themeSheetCss(
      {
        light: {
          ground: CORK,
          words: { text: '#170c05', muted: '#1a0e06', faint: '#1d1007' },
          line: '#8a4a14',
          mark: '#a03c08',
          well: '#ffffff',
          float: CARD,
          panels: { list: { ground: CARD } },
        },
      },
      {},
    );
    // The lightest the accent may be there. A grey of an OKLCH lightness has
    // its cube for a luminance.
    const accent =
      Number(/--panel-list-accent-to: ([^;]+);/.exec(css)?.[1]) ** 3;
    const on = (floor: string) =>
      (hexLuminance(floor) + 0.05) / (accent + 0.05);
    expect(on(CARD)).toBeGreaterThan(4.5);
    expect(on(CORK)).toBeLessThan(3);
  });
});
