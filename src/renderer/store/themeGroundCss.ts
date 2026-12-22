/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  SIDE_NAMES,
  SURFACE_NAMES,
  type ISurface,
  type IThemeRecipe,
} from '../../common/lookPack';
import { MAX_SURFACE_STRENGTH } from '../../common/lookPackWords';
import { drawnLayers } from './surfaceLayerCss';

/**
 * The window's ground as its own layers draw it, from the window's corner
 * wherever they are used: a picture that fills the window is one picture, and
 * the title bar, which wears the ground when a theme gives it nothing of its
 * own, shows the top of it and not a copy cut to the bar.
 */
export const groundLayers = (
  ground: ISurface | undefined,
  pictures: Record<string, string>,
) =>
  drawnLayers(ground, pictures).map(({ css, blend }) => ({
    css: `${css} fixed`,
    blend,
  }));

export const fillsWindow = (ground: ISurface | undefined): boolean =>
  ground?.layers.some((layer) => 'picture' in layer && layer.fit) ?? false;

/**
 * The surfaces that let the ground through (`ISurface.through`): under their
 * own layers, the ground again with the veil the floor lays on it. Written on
 * the body, where the window's colours are the ones the theme's paper has
 * been through (`ThemeSurfaceInk.scss`).
 */
export const throughCss = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'sides'>,
  pictures: Record<string, string>,
  veilOf: (strength: number) => string,
): string => {
  const plain = (colour: string) => `linear-gradient(${colour} 0 0)`;
  const floor = [
    {
      css: plain(
        'color-mix(in srgb, var(--surface-base) var(--theme-ground-veil, 100%), transparent)',
      ),
      blend: 'normal',
    },
    ...groundLayers(theme.surfaces?.ground, pictures),
    { css: plain('var(--surface-base)'), blend: 'normal' },
  ];
  const lines = [
    ...SURFACE_NAMES.map((name) => ({
      name: `theme-${name}`,
      surface: theme.surfaces?.[name],
    })),
    ...SIDE_NAMES.map((name) => ({
      name: `theme-side-${name}`,
      surface: theme.sides?.[name],
    })),
  ].flatMap(({ name, surface }) => {
    if (!surface?.through) {
      return [];
    }
    const all = [...drawnLayers(surface, pictures), ...floor];
    return [
      `--${name}-layers: ${all.map(({ css }) => css).join(', ')};`,
      `--${name}-veil: ${veilOf(surface.strength)};`,
      `--${name}-blend: ${all.map(({ blend }) => blend).join(', ')};`,
    ];
  });
  return lines.length > 0
    ? `:root[data-theme-surfaces] body { ${lines.join(' ')} }`
    : '';
};

/**
 * The window's sections, which are no card to the app and were never painted,
 * in the material of a theme's cards where that stands whole
 * (`strengthWithin`). On the body, as above: the cards may have let the
 * ground through there.
 */
export const sectionsCss = (cards: ISurface | undefined): string =>
  cards && cards.strength > MAX_SURFACE_STRENGTH
    ? `:root[data-theme-surfaces] body { --theme-sections: linear-gradient(color-mix(in srgb, var(--surface-panel) var(--theme-cards-veil), transparent) 0 0), var(--theme-cards-layers); --theme-sections-blend: normal, var(--theme-cards-blend); }`
    : '';
