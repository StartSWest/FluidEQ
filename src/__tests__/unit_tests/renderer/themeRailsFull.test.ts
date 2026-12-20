/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

/**
 * A worn theme's title bar and transport over a full screen (Ivan,
 * 2026-12-18: "shall windows in fullscreen keep the theme in top and bottom
 * bars? I think they should"): they wore the strip every strip over a
 * picture wears, the theme gone from both. jsdom paints nothing, so the
 * rules as compiled are held here.
 */

const rules = styleRules(compileStylesheet('ThemeRails.scss'));
const where = (test: (selector: string) => boolean) =>
  rules.filter((rule) => rule.selectors.some(test));

describe('a worn theme’s rails over a full screen', () => {
  it('dresses the title bar in its rail, over the strip rules’ weight', () => {
    const [header] = where(
      (sel) =>
        sel.startsWith(':root[data-frame-header][data-app-full]') &&
        sel.endsWith('#root#root > .window-titlebar'),
    );
    expect(header.declarations.get('background')).toContain(
      '--frame-header-layers',
    );
    expect(header.declarations.get('--text-primary')).toContain(
      '--frame-header-ink',
    );
  });

  it('dresses the floating transport as the docked one, veil and all', () => {
    const [bar] = where(
      (sel) => sel === ':root[data-frame-bar] .now-playing-bar.is-floating',
    );
    expect(bar.declarations.get('background')).toContain('--frame-bar-layers');
    expect(bar.declarations.get('--frame-bar-veil')).toBe('12%');
  });

  it('dresses nothing where no theme dresses the rails (the control)', () => {
    const rails = where(
      // The full-screen rules this sheet adds: the doubled full-screen mark
      // on the header, the floating bar on its own.
      (sel) =>
        sel.includes('[data-app-full][data-app-full]') ||
        sel.endsWith(' .now-playing-bar.is-floating'),
    );
    // Positive control: the two rules above are among them (the rails'
    // sheet has others of its own over a full screen, all a theme's too).
    expect(rails.length).toBeGreaterThanOrEqual(2);
    expect(
      rails.filter((rule) =>
        rule.selectors.some((sel) => !/data-frame-(header|bar)/.test(sel)),
      ),
    ).toEqual([]);
  });
});
