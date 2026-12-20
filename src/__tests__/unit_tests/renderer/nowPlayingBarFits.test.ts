/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The play bar is never wider than the window (Ivan, 2026-12-17, a 1130px
 * window: its volume and last keys ran past the edge). Measured in the
 * harness from 1080 to 1440px with no theme, Arcade, Cork board and Bauhaus:
 * up to 106px over before, none after. jsdom lays nothing out, so the grid as
 * compiled is held here.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const bar = styleRules(compileStylesheet('_nowPlayingBarBar.scss'));

const columns = () =>
  bar
    .filter((rule) => rule.selectors.includes('.now-playing-bar'))
    .map((rule) => rule.declarations.get('grid-template-columns'))
    .filter(Boolean)[0] ?? '';

describe('the play bar at any width', () => {
  it('keeps its right-hand side as wide as what it holds, and lets the axis spacers give way', () => {
    const template = columns().replace(/\s+/g, ' ');
    expect(template).toContain('minmax(min-content, 1fr)');
    expect(template).toContain('minmax(0, var(--axis-lead))');
    expect(template).toContain('minmax(0, var(--axis-trail))');
    // Control: the track keeps its floor, so the title is what stays.
    expect(template.startsWith('minmax(150px, 1fr)')).toBe(true);
  });
});
