/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A title bar made a pane holds the window's three keys (Ivan, 2026-12-22, Cork
 * board, the bar's end circled). It ended 138px short of the window's edge, for
 * the square keys Windows drew there; the theme's own keys were left outside.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const rules = styleRules(compileStylesheet('ThemeRails.scss'));
const paneBar = (end: string) =>
  rules.filter((rule) =>
    rule.selectors.some(
      (sel) =>
        sel.includes('[data-frame-header=pane]') &&
        sel.includes('.window-titlebar') &&
        sel.endsWith(end),
    ),
  );

describe('the title bar of a theme that makes it a pane', () => {
  it.each(['::before', '::after'])(
    'reaches the window’s end less the theme’s gap (%s)',
    (part) => {
      const rights = paneBar(part).flatMap(
        (rule) => rule.declarations.get('right') ?? [],
      );
      expect(rights.length).toBeGreaterThan(0);
      rights.forEach((right) => expect(right).toBe('var(--frame-gap, 6px)'));
    },
  );

  it('keeps the keys inside it, clear of its rim', () => {
    const [keys] = paneBar('.window-titlebar__controls');
    expect(keys.declarations.get('margin-right')).toBe(
      'calc(8px - var(--titlebar-inset))',
    );
  });
});
