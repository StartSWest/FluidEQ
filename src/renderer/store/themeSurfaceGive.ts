/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { MAX_SURFACE_STRENGTH } from '../../common/lookPackWords';
import { clamp01, paneLightness } from '../utils/oklab';
import {
  DARK_END_SHADE,
  THEME_SHADE_MAX,
  themeShadeTokens,
} from '../utils/themeShade';

/**
 * A worn theme's surfaces give way to a window its member has taken away
 * from the theme's own Brightness.
 *
 * A theme's material is made for one window: carbon, walnut or a night sky
 * for a dark one, paper or plaster for a light one. Its strength and veil
 * were fixed in the pack, so when the member slid a dark theme to the light
 * end the panes and cards turned light under it and its words turned dark,
 * and the dark material stayed at its strength between them: a muddy grey
 * under dark words (Ivan, 2026-12-16, Racing carbon at 100: "fix the color
 * on cards this was a dark theme but I incread the brigness to 100% making
 * it light all things in ui needs to adpat properlt"). A light theme slid
 * dark did the same the other way.
 *
 * So each surface's veil, the window's own colour laid back over the
 * material, rises with how far the panes' lightness stands from the panes'
 * lightness at the theme's own Brightness: none within `GIVE_FROM` of it,
 * so a dark theme keeps its whole material across the dark stretch it was
 * made for, then up to all but `KEPT` of the material `GIVE_SPAN` further
 * on. What is kept is enough to say which theme it is, and too little to
 * darken a light window under its words: the strongest surface of any
 * theme, 0.34, keeps 0.085.
 *
 * A card's own colour is a third opaque, so a veil of it could never hide
 * more than a third of the material: a card lays the window's base under its
 * colour instead (`--theme-cards-ground`, `$card-theme-ground`), as much as
 * leaves the card no more of the material than `KEPT` leaves any other
 * surface. That base came first as a switch at the theme's side alone, at
 * the share the theme leaves its cards: Arcade's cards stood whole up to 76
 * and 18% black at 77. A cover at the other surfaces' share left a black
 * material at the strongest a card may be 4.1:1 under a light window's quiet
 * words.
 *
 * A material that stands whole (`strengthWithin`) gives down to the same
 * place as the strongest of the others: a quarter of all of it, black under
 * a light window's words, would be the mud this ends.
 *
 * One rule for every theme, worked out in the sheet itself from the
 * lightness the Brightness writes (`--window-lightness`, `themeShadeRule`),
 * so dragging the slider repaints no sheet of the theme's.
 */
export const GIVE_FROM = 0.08;
export const GIVE_SPAN = 0.4;
export const KEPT = 0.25;

/** The panes' lightness at a Brightness, as `--window-lightness` writes it. */
export const lightnessAt = (shade: number): number =>
  paneLightness(themeShadeTokens(shade)['--surface-panel']);

/** How much of the way a surface has given, 0 at home to 1 far from it. */
export const giveOf = (panes: number, own: number): number =>
  clamp01((Math.abs(panes - own) - GIVE_FROM) / GIVE_SPAN);

/**
 * How much of its colour a card lays over the theme's material: the share
 * `$surface-card` is opaque.
 */
export const CARD_SHARE = 0.34;

/** The share of its strength a surface loses by giving all the way. */
const fallOf = (strength: number): number =>
  1 - (KEPT * Math.min(strength, MAX_SURFACE_STRENGTH)) / (strength || 1);

/** What is left of a surface's strength where it has given `give`. */
export const strengthAfter = (strength: number, give: number): number =>
  strength * (1 - fallOf(strength) * give);

/**
 * The least a theme's surfaces give anywhere on the light stretch: none for
 * a theme made for a light window, the give at its first step for one made
 * for a dark window, which gives more at every step past it.
 */
export const leastLightGive = (own: number): number => {
  const first = lightnessAt(DARK_END_SHADE + 1);
  const last = lightnessAt(THEME_SHADE_MAX);
  if (own < first) {
    return giveOf(first, own);
  }
  return own > last ? giveOf(last, own) : 0;
};

const round = (value: number) => Math.round(value * 1000) / 1000;

/**
 * How far the surfaces have given, as the sheet works it out: the window's
 * lightness against the theme's own. Without a window lightness (a sheet
 * read where no Brightness is written) it stands at the theme's own and
 * nothing gives.
 */
export const giveCss = (own: number): string => {
  const panes = `var(--window-lightness, ${round(own)})`;
  const apart = `max(${panes} - ${round(own)}, ${round(own)} - ${panes})`;
  return `--theme-surface-give: clamp(0, (${apart} - ${GIVE_FROM}) / ${GIVE_SPAN}, 1);`;
};

/** How much of the material a card shows with this much strength left to it, and no cover. */
export const cardShows = (left: number): number => 1 - CARD_SHARE * (1 - left);

/**
 * How much of the material a card shows where its surfaces have given all
 * the way, under its veil (risen with them) and no cover.
 */
export const cardShowsGiven = (strength: number): number =>
  cardShows(strengthAfter(strength, 1));

/**
 * The share of the window's base under a card where the surfaces have given
 * all the way: what leaves the card showing only what is left of its
 * strength.
 */
export const cardGroundGiven = (strength: number): number =>
  1 - strengthAfter(strength, 1) / cardShowsGiven(strength);

/** The base under the cards, rising with the give to `cardGroundGiven`. */
export const cardGroundCss = (strength: number): string =>
  `--theme-cards-ground: calc(var(--theme-surface-give) * ${round(cardGroundGiven(strength) * 100)}%);`;

/** A surface's veil that rises as the surfaces give. */
export const givingVeilCss = (strength: number): string => {
  const percent = Math.round(strength * 1000) / 10;
  return `calc(100% - ${percent}% * (1 - ${round(fallOf(strength))} * var(--theme-surface-give, 0)))`;
};
