/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme's cards as the Brightness takes the window away from the
 * theme's own (Ivan, 2026-12-16: "this was a dark theme but I increased the
 * brightness to 100% making it light, all things in UI need to adapt
 * properly"). A card's own colour is translucent, so laid back alone over
 * Arcade's near-black cards it left them a dark slab under the light
 * window's dark words. The window's base, which follows the Brightness, is
 * laid under the card as the theme's surfaces give way
 * (`themeSurfaceGive.ts`): none at the theme's own Brightness, where its
 * cards look as they were drawn. jsdom paints nothing: the rules as the app
 * writes them and the card's layers as compiled are what is held.
 */

import type { IThemeRecipe } from 'common/lookPack';
import { windowSurfacesCss } from 'renderer/store/lookPackCss';
import {
  cardGroundGiven,
  giveOf,
  lightnessAt,
} from 'renderer/store/themeSurfaceGive';
import { DARK_END_SHADE, THEME_SHADE_MAX } from 'renderer/utils/themeShade';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const GRADIENT = {
  gradient: {
    angle: 165,
    stops: [
      ['#0a2218', 0],
      ['#020806', 85],
    ] as [string, number][],
  },
};

const theme = (
  shade: number | undefined,
  surfaces: IThemeRecipe['surfaces'],
): Parameters<typeof windowSurfacesCss>[0] =>
  shade === undefined ? { surfaces } : { shade, surfaces };

const groundOf = (css: string): string[] =>
  [...css.matchAll(/--theme-cards-ground: [^;]+;/g)].map(([line]) => line);
const ground = (strength: number) =>
  `--theme-cards-ground: calc(var(--theme-surface-give) * ${Math.round(cardGroundGiven(strength) * 100000) / 1000}%);`;

describe('the window’s base under a theme’s cards, as the Brightness leaves the theme’s own', () => {
  it('rises under a dark theme to what leaves the card its kept share, by the light end', () => {
    // Arcade: shade 2, cards at 0.18.
    const css = windowSurfacesCss(
      theme(2, { cards: { strength: 0.18, layers: [GRADIENT] } }),
      {},
    );
    expect(groundOf(css)).toEqual([ground(0.18)]);
    expect(giveOf(lightnessAt(THEME_SHADE_MAX), lightnessAt(2))).toBe(1);
  });

  it('rises under a light theme by the dark end', () => {
    // Paper studio: shade 92, cards at 0.1.
    const css = windowSurfacesCss(
      theme(92, { cards: { strength: 0.1, layers: [GRADIENT] } }),
      {},
    );
    expect(groundOf(css)).toEqual([ground(0.1)]);
    expect(giveOf(lightnessAt(0), lightnessAt(92))).toBe(1);
  });

  it('is none at the theme’s own Brightness, some on the way, all once the window turns', () => {
    const own = lightnessAt(2);
    expect(giveOf(own, own)).toBe(0);
    const late = giveOf(lightnessAt(DARK_END_SHADE), own);
    expect(late).toBeGreaterThan(0);
    expect(late).toBeLessThan(1);
    expect(giveOf(lightnessAt(DARK_END_SHADE + 1), own)).toBe(1);
  });

  it('adds nothing when the theme draws no cards, or its side is not known', () => {
    // The control above writes it; the same theme without cards, or without
    // its shade, writes no line for them.
    const panes = windowSurfacesCss(
      theme(2, { panes: { strength: 0.2, layers: [GRADIENT] } }),
      {},
    );
    expect(panes).toContain('--theme-panes-veil');
    expect(groundOf(panes)).toEqual([]);
    const unknown = windowSurfacesCss(
      theme(undefined, { cards: { strength: 0.18, layers: [GRADIENT] } }),
      {},
    );
    expect(unknown).toContain('--theme-cards-veil: 82%');
    expect(groundOf(unknown)).toEqual([]);
  });
});

describe('a card’s face as compiled', () => {
  // The card's face: the rule that lays a theme's cards, at rest.
  const card = styleRules(compileStylesheet('Gallery.scss')).find(
    (rule) =>
      rule.selectors.includes('.gallery-card') &&
      (rule.declarations.get('background') ?? '').includes(
        '--theme-cards-layers',
      ),
  );
  const background = card?.declarations.get('background') ?? '';
  const ground = background.indexOf('var(--theme-cards-ground, 0%)');
  const veil = background.indexOf('var(--theme-cards-veil, 100%)');
  const layers = background.indexOf('var(--theme-cards-layers');

  it('lays the base, clear unless set, between the card’s colour and the theme’s cards', () => {
    expect(card).toBeDefined();
    expect(ground).toBeGreaterThan(-1);
    expect(background).toContain(
      'color-mix(in srgb, var(--surface-base) var(--theme-cards-ground, 0%), transparent)',
    );
    expect(veil).toBeGreaterThan(-1);
    expect(veil).toBeLessThan(ground);
    expect(ground).toBeLessThan(layers);
  });

  it('blends the base as it is, one blend for each layer', () => {
    // Glow, the card's colour, the base, then the theme's cards.
    expect(card?.declarations.get('background-blend-mode')).toBe(
      'normal, normal, normal, var(--theme-cards-blend, normal)',
    );
  });
});
