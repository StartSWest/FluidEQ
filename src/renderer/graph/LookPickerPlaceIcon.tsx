/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusCategory } from 'common/plusGallery';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import type { TPickerPlace } from './lookPickerFilter';

/**
 * A glyph for each of the gallery's categories, drawn at the menu icons'
 * own weight (MenuIcon's 1.7 on a 24 grid is 1.13 on this 16 one), so a
 * category in the picker's rail stands in the same column as the Library's
 * shelves. None of them had a picture before: they were words on pills.
 */
const CATEGORY_PATHS: Record<TPlusCategory, string> = {
  spectrums:
    'M1 11.5c2 0 1.8-7 3.5-7s1.6 5 3.2 5 1.8-7.5 3.6-7.5 1.6 7.5 3.7 8M1 14.5h14',
  nature: 'M8 14c0-5 3-9 7-11-1 6-3 9-7 11zM8 14C6 11 3 10 1 10c2 3 4 4 7 4z',
  music:
    'M6 12.5V3.6l7-1.6v9M6 12.5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM13 11a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  seasons:
    'M4.4 9.5A2.7 2.7 0 0 1 4.9 4a3.6 3.6 0 0 1 6.9 1.1 2.2 2.2 0 0 1-.4 4.4zM5 12l-.7 2M8.2 12l-.7 2M11.4 12l-.7 2',
  cozy: 'M5.6 2h4.8l2.1 5h-9zM8 7v6.5M5 13.5h6M10.5 7v2',
  'still-life': 'M6 2h4M6.6 2v2.6C4 6.5 3.9 12 6 13.6h4c2.1-1.6 2-7.1-.6-9V2',
  'sci-fi':
    'M1.5 9c0 1.6 2.9 2.9 6.5 2.9s6.5-1.3 6.5-2.9S11.6 6.1 8 6.1 1.5 7.4 1.5 9zM4.8 6.5C5 4.2 6.3 3 8 3s3 1.2 3.2 3.5M5 13.5l-.7 1.3M11 13.5l.7 1.3M8 13.7v1.5',
  fantasy:
    'M2.5 13.5l6.7-6.7M11 1.5l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6L7.5 5l2.6-.9zM3.5 3.5v2M2.5 4.5h2M12.5 11v2M11.5 12h2',
  characters:
    'M8 7.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.5 14.5c.4-3 2.6-4.6 5.5-4.6s5.1 1.6 5.5 4.6',
  anime:
    'M1.5 8.5C3 5 5.3 3.3 8 3.3s5 1.7 6.5 5.2M8 13.5a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2zM9.4 8.6a.6.6 0 1 0 0-1.2.6.6 0 0 0 0 1.2zM3 5l-1.2-1M13 5l1.2-1',
  party:
    'M8 14.5a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM8 4.5v-3M3.3 8h9.4M3.3 11.1h9.4M8 4.5c-2.5 2.5-2.5 7.5 0 10M8 4.5c2.5 2.5 2.5 7.5 0 10',
  travel:
    'M8 14.5c3-3.4 4.5-5.9 4.5-8.1a4.5 4.5 0 1 0-9 0c0 2.2 1.5 4.7 4.5 8.1zM8 8.2a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z',
  minimal: 'M8 10.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM2 13.5h12',
  other:
    'M3.2 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM8 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM12.8 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  cities: 'M2 14V7h4v7M6 14V3h5v11M11 14V8h3v6M1 14h14',
  space:
    'M8 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM1.5 10.5c2 1.6 11-1.6 13-5',
  water: 'M1 6c2-2 3-2 5 0s3 2 5 0 3-2 4-1M1 10c2-2 3-2 5 0s3 2 5 0 3-2 4-1',
  'fire-light':
    'M8 15c3 0 5-2 5-5 0-3-3-5-3-8-2 1-3 3-3 5-1-1-2-2-2-3-1 2-2 4-2 6 0 3 2 5 5 5z',
  'retro-games':
    'M3 5h10a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4.5 7v3M3 8.5h3M10.5 8h.01M12 9.5h.01',
  animals:
    'M8 14c2 0 4-1 4-3s-2-3-4-3-4 1-4 3 2 3 4 3zM3 6.5v.1M13 6.5v.1M6 3.5v.1M10 3.5v.1',
  abstract: 'M5 2.5l3.5 6h-7zM11 14a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 10.5h5v4H2z',
  'worlds-3d':
    'M8 1.5l6 3.3v6.4L8 14.5 2 11.2V4.8zM8 8l6-3.2M8 8L2 4.8M8 8v6.5',
};

/**
 * Every place's glyph: the categories their own, the rest the app's menu
 * glyphs. A record over every place, so a new category or family cannot
 * reach the rail without one.
 */
const GLYPHS: Record<TPickerPlace, { menu: MenuIconName } | { path: string }> =
  {
    everything: { menu: 'viewGrid' },
    favorites: { menu: 'star' },
    fresh: { menu: 'sparkle' },
    'all-scenes': { menu: 'scene' },
    analysis: { menu: 'graph' },
    scenes: { menu: 'eqBars' },
    illustrated: { menu: 'image' },
    lines: { menu: 'graph' },
    fills: { menu: 'graph' },
    bars: { menu: 'eqBars' },
    points: { menu: 'eqBars' },
    spectrums: { path: CATEGORY_PATHS.spectrums },
    nature: { path: CATEGORY_PATHS.nature },
    cities: { path: CATEGORY_PATHS.cities },
    space: { path: CATEGORY_PATHS.space },
    water: { path: CATEGORY_PATHS.water },
    'fire-light': { path: CATEGORY_PATHS['fire-light'] },
    'retro-games': { path: CATEGORY_PATHS['retro-games'] },
    animals: { path: CATEGORY_PATHS.animals },
    abstract: { path: CATEGORY_PATHS.abstract },
    'worlds-3d': { path: CATEGORY_PATHS['worlds-3d'] },
    music: { path: CATEGORY_PATHS.music },
    seasons: { path: CATEGORY_PATHS.seasons },
    cozy: { path: CATEGORY_PATHS.cozy },
    'still-life': { path: CATEGORY_PATHS['still-life'] },
    'sci-fi': { path: CATEGORY_PATHS['sci-fi'] },
    fantasy: { path: CATEGORY_PATHS.fantasy },
    characters: { path: CATEGORY_PATHS.characters },
    anime: { path: CATEGORY_PATHS.anime },
    party: { path: CATEGORY_PATHS.party },
    travel: { path: CATEGORY_PATHS.travel },
    minimal: { path: CATEGORY_PATHS.minimal },
    other: { path: CATEGORY_PATHS.other },
  };

export default function LookPickerPlaceIcon({
  place,
  className,
}: {
  place: TPickerPlace;
  className: string;
}) {
  const glyph = GLYPHS[place];
  if ('menu' in glyph) {
    return <MenuIcon name={glyph.menu} className={className} />;
  }
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={glyph.path} />
    </svg>
  );
}
