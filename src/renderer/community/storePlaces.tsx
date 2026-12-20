/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import type { TPlusPlace } from '../plus/plusNavigation';
import { useTranslation } from '../utils/I18nContext';
import Glyph, { type TCommunityGlyph } from './Glyph';

// The rows alone, apart from `CommunityPanel`: the Help's drawing of the
// rail and What's New draw them too, and the panel imports What's New.

export interface IPlace {
  place: TPlusPlace;
  glyph: TCommunityGlyph;
  name: TranslationKey;
  blurb: TranslationKey;
}

/**
 * The Store's rail, top to bottom (Ivan, 2026-12-11/12: "instead of Scenes
 * we have Store on the top"): what is featured, the scenes, and a shelf for
 * every kind of look it sells, there whether or not it has looks yet ("pero
 * faltan mas opciones en la tienda para las otras cosas"); then, under a
 * rule, what the account has and the lighting the scenes drive. The Studio is a place still, opened from Scenes' Create
 * scene rather than from the rail ("inside scenes perhaps we can put create
 * new or something that will open studio").
 */
export const PLACES: readonly IPlace[] = [
  {
    place: 'featured',
    glyph: 'star',
    name: 'lookStore.place.featured',
    blurb: 'lookStore.place.featured.blurb',
  },
  {
    place: 'visualizers',
    glyph: 'looks',
    name: 'lookStore.place.scenes',
    blurb: 'plus.visualizers.blurb',
  },
  {
    place: 'graphs',
    glyph: 'graph-style',
    name: 'lookStore.place.graphs',
    blurb: 'lookStore.place.graphs.blurb',
  },
  {
    place: 'knobs',
    glyph: 'knob',
    name: 'lookStore.place.knobs',
    blurb: 'lookStore.place.knobs.blurb',
  },
  {
    place: 'sliders',
    glyph: 'slider',
    name: 'lookStore.place.sliders',
    blurb: 'lookStore.place.sliders.blurb',
  },
  // The top wave and the output meter, each a shelf of its own (Ivan,
  // 2026-12-14, the shelves' option A: "put the meter and top wave in the
  // store"), after the controls, which are the other instruments one wears.
  {
    place: 'waves',
    glyph: 'wave',
    name: 'lookStore.place.waves',
    blurb: 'lookStore.place.waves.blurb',
  },
  {
    place: 'meters',
    glyph: 'meter',
    name: 'lookStore.place.meters',
    blurb: 'lookStore.place.meters.blurb',
  },
  {
    place: 'rack',
    glyph: 'rack',
    name: 'lookStore.place.rack',
    blurb: 'lookStore.place.rack.blurb',
  },
  {
    place: 'theme',
    glyph: 'theme',
    name: 'lookStore.place.theme',
    blurb: 'lookStore.place.theme.blurb',
  },
];

/** Under the rule: what is the account's, and the lights the scenes drive. */
export const OWN_PLACES: readonly IPlace[] = [
  {
    place: 'yours',
    glyph: 'check',
    name: 'lookStore.place.yours',
    blurb: 'lookStore.place.yours.blurb',
  },
  {
    place: 'lighting',
    glyph: 'lighting',
    name: 'lighting.title',
    blurb: 'lighting.rail.blurb',
  },
];

/** One place in the rail: its picture, its name, what it is for on hover. */
export function PlaceRow({
  entry,
  shown,
  onOpen,
}: {
  entry: IPlace;
  shown: TPlusPlace;
  onOpen: (place: TPlusPlace) => void;
}) {
  const { t } = useTranslation();
  // The Studio is opened from Scenes, so Scenes stays lit while it is open.
  const isActive =
    shown === entry.place ||
    (shown === 'studio' && entry.place === 'visualizers');
  return (
    <button
      type="button"
      className={`community__channel${isActive ? ' is-active' : ''}`}
      aria-current={isActive ? 'true' : undefined}
      // What the place is for: the row is one line now, as the Library's
      // shelves are, and this was its second.
      title={t(entry.blurb)}
      onClick={() => onOpen(entry.place)}
    >
      <span className="community__channel-mark">
        <Glyph name={entry.glyph} />
      </span>
      <span className="community__channel-text studio-rail__word">
        <span className="community__channel-name">{t(entry.name)}</span>
        <span className="community__channel-blurb">{t(entry.blurb)}</span>
      </span>
    </button>
  );
}
