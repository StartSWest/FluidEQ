/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Compact player and the window's play bar wear the theme's whole
 * material (Ivan, 2026-12-16, of the mockups' option C: "go with c"): the
 * strip and the transport its rails, the sound and queue panes its plate,
 * the floor its ground; their words in the theme's inks for those grounds.
 * jsdom paints nothing, so the sheets are held by their compiled shape.
 */

import { compileStylesheet, styleRules } from '../../../utils/stylesheetRules';

const amp = styleRules(compileStylesheet('MiniPlayer.scss'));
const rails = styleRules(compileStylesheet('ThemeRails.scss'));

const themed = amp.filter((rule) =>
  rule.selectors.some((selector) => selector.includes('[data-theme-plate]')),
);
const ruleFor = (part: string) =>
  themed.find((rule) =>
    rule.selectors.some((selector) => selector.endsWith(part)),
  );

describe('the Compact player under a theme', () => {
  it('keys its theme rules on its scope’s root, so they apply at all', () => {
    // Positive control: the theme's rules are in the sheet, under the scope.
    expect(themed.length).toBeGreaterThan(3);
    themed.forEach((rule) => {
      expect(rule.within.join(' ')).toContain('@scope');
      // Inside \`@scope\` a selector that names no \`:scope\` is read as under
      // the scope's root: written with \`:root\` they matched in the CSSOM and
      // never applied.
      rule.selectors.forEach((selector) => {
        expect(selector.startsWith(':scope[data-theme-plate]')).toBe(true);
      });
    });
  });

  it('lays the theme’s plate on its sound and queue panes, with the plate’s quiet inks', () => {
    const panes = ruleFor('.player-shelf');
    const background = panes?.declarations.get('background') ?? '';
    expect(background).toContain('var(--plate-skin');
    expect(background).toContain('var(--plate-base');
    expect(panes?.declarations.get('--player-text-soft')).toContain(
      '--plate-ink-muted',
    );
    expect(panes?.declarations.get('--player-ink-bright')).toBe(
      'var(--accent-light)',
    );
  });

  it('lays the play bar’s rail on its transport, at the window bar’s strength', () => {
    const dock = ruleFor('.player-dock');
    expect(dock?.declarations.get('--frame-bar-veil')).toBe('12%');
    expect(dock?.declarations.get('background')).toContain(
      'var(--frame-bar-layers',
    );
    const bar = rails.find(
      (rule) =>
        rule.declarations.has('--frame-bar-veil') &&
        rule.selectors.some((selector) =>
          selector.endsWith('.now-playing-bar:not(.is-floating)'),
        ),
    );
    expect(bar?.declarations.get('--frame-bar-veil')).toBe('12%');
    expect(
      bar?.selectors.every((s) => s.startsWith(':root[data-theme-frame]')),
    ).toBe(true);
  });

  it('changes nothing with no theme worn', () => {
    // Every rule that names the plate's material waits on a worn theme.
    const material = amp.filter((rule) =>
      [...rule.declarations.values()].some((value) =>
        /var\(--(plate-skin|frame-bar-layers|frame-header-layers)/.test(value),
      ),
    );
    expect(material.length).toBeGreaterThan(0);
    material.forEach((rule) =>
      rule.selectors.forEach((selector) =>
        expect(selector).toContain('[data-theme-plate]'),
      ),
    );
  });
});
