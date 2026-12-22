/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The window's surfaces in what the theme is made of (Ivan, 2026-12-22: "find
 * issues and inconsistencies"): grey panes round cork, brown ones round
 * concrete. The app writes a hue and a little colour; the sheet gives them to
 * each surface at its own lightness.
 */

import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const numbers = (paper: string | undefined) => {
  const css = windowSurfacesCss({ paper, shade: 14 }, {});
  const read = (name: string) => {
    const found = new RegExp(`${name}: ([\\d.]+)[; ]`).exec(css);
    return found ? Number(found[1]) : undefined;
  };
  return {
    chroma: read('--theme-paper-chroma'),
    hue: read('--theme-paper-hue'),
  };
};

describe('a theme’s paper as the window wears it', () => {
  it('is denim’s blue, held to what a pane can carry', () => {
    const { chroma, hue } = numbers('#142246');
    expect(hue).toBeGreaterThan(255);
    expect(hue).toBeLessThan(275);
    expect(chroma).toBe(0.034);
  });

  it('is next to no colour for concrete', () => {
    expect(numbers('#36393c').chroma).toBeLessThan(0.01);
  });

  it('is not written for a theme that names none', () => {
    expect(numbers(undefined)).toEqual({ chroma: undefined, hue: undefined });
  });
});

describe('the sheet that gives it to the surfaces', () => {
  const rules = styleRules(compileStylesheet('ThemeSurfaceInk.scss'));
  const on = (selector: string) =>
    rules.filter((rule) => rule.selectors.includes(selector));

  it('keeps each surface’s own lightness, and itself with no paper', () => {
    const pane = on(':root[data-theme-surfaces] body')
      .map((rule) => rule.declarations.get('--surface-panel'))
      .find((value) => value !== undefined);
    expect(pane).toContain('from var(--outside-surface-panel)');
    expect(pane).toContain('min(l,');
    expect(pane).toContain('var(--theme-paper-chroma, c)');
    expect(pane).toContain('var(--theme-paper-hue, h)');
  });

  it('names every one of them on the root first', () => {
    const outside = on(':root[data-theme-surfaces]').flatMap((rule) =>
      [...rule.declarations.keys()].filter((name) =>
        name.startsWith('--outside-surface'),
      ),
    );
    expect(outside).toHaveLength(11);
  });
});
