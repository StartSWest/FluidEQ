/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Compact player's words and glyphs under a worn theme, each on the
 * ground it was made for (Ivan, 2026-12-17, circling Arcade's AUTO and its
 * Smart EQ key: "review all amp ui to make sure all theme are perfect"). Every
 * word in the player was measured against what is drawn behind it in all 40
 * themes; jsdom paints nothing, so the rules as compiled are held here, each
 * beside the case it must leave alone.
 */

import { compileStylesheet, styleRules } from '../../../utils/stylesheetRules';

const amp = styleRules(compileStylesheet('MiniPlayer.scss'));
const page = styleRules(compileStylesheet('FrequencyBand.scss'));
const controls = styleRules(compileStylesheet('Button.scss'));

const declared = (
  rules: ReturnType<typeof styleRules>,
  end: string,
  property: string,
) =>
  rules
    .filter((rule) => rule.selectors.some((selector) => selector.endsWith(end)))
    .map((rule) => rule.declarations.get(property))
    .filter(Boolean);

describe('the Compact player’s inks under a worn theme', () => {
  it('prints a slider panel’s names on its plate and its figures in its window, as the EQ page does', () => {
    const name = '.player-band__hz:not(:has(> .player-band__auto))';
    expect(declared(amp, name, 'background')).toEqual([
      'var(--eq-label-plate, transparent)',
    ]);
    expect(declared(amp, '.player-band__value', 'background')).toEqual([
      'var(--eq-readout-window, transparent)',
    ]);
    // Each reaches out past its word by the margin it takes back, so no
    // fader moves.
    expect(declared(amp, name, 'margin-inline')).toEqual(['-2px']);
    expect(declared(amp, name, 'padding-inline')).toEqual(['2px']);
    // Control: the EQ page draws the same plate and window under the same
    // inks; the player printed the inks alone, Arcade's dark names on its
    // dark deck.
    expect(
      declared(page, 'button.band-frequency-caption', 'background'),
    ).toContain('var(--eq-label-plate, transparent)');
    expect(declared(page, '.band-gain-caption', 'background')).toContain(
      'var(--eq-readout-window, transparent)',
    );
  });

  it('makes the preamp’s key the plate itself while lit, and the plate’s outline while not', () => {
    const lit = declared(amp, '.player-band__auto.is-on', 'background');
    expect(lit).toHaveLength(1);
    expect(lit[0]).toMatch(/^var\(--eq-label-plate, /);
    expect(declared(amp, '.player-band__auto', 'color')).toContain(
      'var(--eq-label-plate, inherit)',
    );
    // Control: with no plate, the lit key is the accent's tint it always was.
    expect(lit[0]).toContain('var(--accent) 18%');
  });

  it('prints the step arrows in a slider panel’s own ink, deepened on a light ground without one', () => {
    const fill = declared(amp, '.arrow-up path', 'fill');
    expect(fill.length).toBeGreaterThan(0);
    fill.forEach((value) => {
      expect(value).toMatch(/^var\(--eq-num-ink, /);
      // Control: with no panel, the band's colour under the window's ceiling,
      // which is 1 on a dark window: the band's own.
      expect(value).toContain('var(--ink-ceiling, 1)');
    });
  });

  it('draws Smart EQ’s glyph in the theme’s “on” ink, the row’s ink with no theme', () => {
    expect(
      declared(amp, '.button.small.eq-mode__main:not(.subtle)', 'color'),
    ).toEqual(['var(--dress-on-ink, var(--player-text))']);
  });

  it('reads the foot and the title’s quiet glyphs on the theme’s own terms', () => {
    const themed = amp.filter((rule) =>
      rule.selectors.some((selector) =>
        selector.startsWith(':scope[data-theme-plate]'),
      ),
    );
    const foot = themed.find((rule) =>
      rule.selectors.some((selector) => selector.endsWith('.player-foot')),
    );
    const stage = themed.find((rule) =>
      rule.selectors.some((selector) =>
        selector.endsWith('> .player-stage:not(.has-scene)'),
      ),
    );
    // The foot's words on the ground at the theme's own veil, which its inks
    // were measured on.
    expect(foot?.declarations.has('--theme-ground-veil')).toBe(false);
    // Control: the stage keeps the stronger texture Ivan chose for the amp.
    expect(stage?.declarations.get('--theme-ground-veil')).toBe('30%');
    const title = themed.find((rule) =>
      rule.selectors.some((selector) => selector.endsWith('.player-title')),
    );
    expect(title?.declarations.get('--player-text-soft')).toBe(
      'var(--text-muted)',
    );
  });
});

describe('a lit button under a worn theme', () => {
  it('wears the switch that is on when it says it is a state, never the suggested action’s key', () => {
    const states =
      '[aria-pressed], [aria-checked], [aria-selected], [aria-current], [aria-expanded]';
    const asState = controls.filter((rule) =>
      rule.selectors.some((selector) => selector.includes(`:where(${states})`)),
    );
    const backgrounds = asState
      .map((rule) => rule.declarations.get('background'))
      .filter(Boolean);
    expect(
      backgrounds.some((value) => value?.includes('--dress-on-face')),
    ).toBe(true);
    // Control: the suggested action itself keeps the theme's accent key.
    const lit = controls
      .filter(
        (rule) =>
          !rule.selectors.some((selector) => selector.includes(':where(')),
      )
      .map((rule) => rule.declarations.get('background'))
      .filter(Boolean);
    expect(lit.some((value) => value?.includes('--dress-lit-face'))).toBe(true);
  });
});
