/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import { Fragment, type ReactNode } from 'react';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import type { TPlusPlace } from '../plus/plusNavigation';
import { LookPicture } from '../store/LookParts';
import useShownPreviews from '../store/lookPictureSide';
import { ownedLookPack, useLookStore } from '../store/lookStoreState';
import { shelfOfKind } from '../store/StoreLooks';
import {
  takeOffPiece,
  themeBringing,
  type TWornPart,
} from '../store/takeOffPiece';
import { useWornInstruments } from '../store/wornInstruments';
import { takeOffWindowTheme, useWornLooks } from '../store/wornLooks';
import { packIdOf } from '../utils/controlPack';
import { useSelectedLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { useKnobDesign } from '../utils/knobDesign';
import { useSliderHandle } from '../utils/sliderHandle';
import { STORE_LOOK_PREFIX, isStoreLookId } from '../utils/storeGraphLooks';
import ThemeShowRow from '../themeShow/ThemeShowRow';
import KnobArt from './controls/KnobArt';
import SliderArt from './controls/SliderArt';
import SliderMenuChoices from './controls/SliderMenuChoices';

interface IWornRow {
  key: 'theme' | 'rack' | 'graph' | 'wave' | 'meter' | 'sliders' | 'knobs';
  glyph: TCommunityGlyph;
  label: TranslationKey;
  /** The Store pack worn for it, by id; none when the app's own is worn. */
  packId: string | undefined;
  place: TPlusPlace;
  /** The piece of the window it is; the theme itself is none. */
  part?: TWornPart;
}

/** A Store look's own picture, on the side the window is (dark or light). */
// Never `fill`: that lays the picture over a box it is given, absolutely,
// and in a menu row with no box of its own it stood at the panel's top-left
// corner over the engine card, once the Store's sheet had loaded (Ivan,
// 2026-12-14, "bug", a Store theme worn). The thumb is its own frame.
function WornPicture({ look }: { look: ILookListing }) {
  const [preview] = useShownPreviews(look);
  return (
    <LookPicture
      pack={look.id}
      preview={preview}
      className="worn-looks__thumb"
    />
  );
}

/**
 * What a row wears, seen: the handle and the knob drawn as they are worn,
 * whether the app's own or a pack's; a theme, a DSP skin or a graph style by
 * its Store picture (Ivan, 2026-12-14: "add thumbnails to each option to see
 * right there which slider, knob, graph style, DSP and window theme").
 */
function WornThumb({
  row,
  listing,
}: {
  row: IWornRow;
  listing: readonly ILookListing[];
}) {
  const handle = useSliderHandle();
  const design = useKnobDesign();
  if (row.key === 'sliders') {
    return (
      <span className="worn-looks__thumb is-art" aria-hidden="true">
        <SliderArt handle={handle} at={0.5} />
      </span>
    );
  }
  if (row.key === 'knobs') {
    return (
      <span className="worn-looks__thumb is-art" aria-hidden="true">
        <KnobArt design={design} progress={66} />
      </span>
    );
  }
  const look =
    row.packId === undefined
      ? undefined
      : listing.find(({ id }) => id === row.packId);
  return look ? <WornPicture look={look} /> : null;
}

/**
 * The window's whole look, one row a part, in the actions menu's look
 * column (Ivan, 2026-12-14: "a way to remove the looks in the main menu ...
 * options for choosing look or removing skins, sliders, knobs"). Each row
 * shows what is worn, its picture and its name. The name opens where
 * another is chosen: the Store on the worn look's own page ("clicking on one
 * will go to that tab and have it selected"), or where looks of its kind are
 * when FluidEQ's own is worn. The sliders and the knobs too: they opened the
 * Controls picker in the menu's place, a second list of what the Store
 * shelves already show (Ivan, 2026-12-14: "get rid of these dude", "it
 * should send to the store not there"); the sliders' size and pane stay
 * under their row (`SliderMenuChoices`), the three set apart by a
 * hairline above and below as the sliders' own section (Ivan, 2026-12-14:
 * "add divider top and bottom so is more clear to user all those options
 * are for sliders"). The theme's cross takes off everything it put on that
 * is still on, its Brightness and Tint included (`takeOffWindowTheme`). A
 * piece's takes that piece off: back to the worn theme's own, and from that to
 * FluidEQ's (`takeOffPiece`). Where FluidEQ's own is worn there is nothing to
 * take off, and the way back to the theme's stands in the cross's place, with
 * the arrow it has beside Brightness and Tint (`ThemeColourReset`).
 */
const WornLooksSection = ({
  onChoose,
  themeColours,
}: {
  /** The Store at the kind's place, on the worn look's own page if there is one. */
  onChoose: (place: TPlusPlace, packId?: string) => void;
  /**
   * The window's Brightness and Tint, under the Window theme row: a theme
   * sets them, and taking it off puts them back (Ivan, 2026-12-14: "move
   * tint and brightness there so it can be reset and set by themes").
   */
  themeColours?: ReactNode;
}) => {
  const { t, locale } = useTranslation();
  const { listing } = useLookStore();
  const { rack, theme } = useWornLooks();
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const lookId = useSelectedLookId();
  const instruments = useWornInstruments();

  const rows: IWornRow[] = [
    {
      key: 'theme',
      glyph: 'theme',
      label: 'lookStore.kind.theme',
      packId: theme,
      place: 'theme',
    },
    {
      key: 'rack',
      glyph: 'rack',
      label: 'lookStore.part.rack',
      packId: rack,
      place: 'rack',
      part: 'rack',
    },
    {
      key: 'graph',
      glyph: 'graph-style',
      label: 'lookStore.part.graph',
      packId: isStoreLookId(lookId)
        ? lookId.slice(STORE_LOOK_PREFIX.length)
        : undefined,
      place: 'graphs',
      part: 'graph',
    },
    // The top wave and the output meter, worn from their own shelves or
    // brought by a theme (Ivan, 2026-12-14).
    {
      key: 'wave',
      glyph: 'wave',
      label: 'lookStore.part.wave',
      packId: instruments.wave,
      place: 'waves',
      part: 'wave',
    },
    {
      key: 'meter',
      glyph: 'meter',
      label: 'lookStore.part.meter',
      packId: instruments.meter,
      place: 'meters',
      part: 'meter',
    },
    {
      key: 'sliders',
      glyph: 'slider',
      label: 'lookStore.place.sliders',
      packId: packIdOf(handle),
      place: 'sliders',
      part: 'slider',
    },
    {
      key: 'knobs',
      glyph: 'knob',
      label: 'lookStore.place.knobs',
      packId: packIdOf(design),
      place: 'knobs',
      part: 'knob',
    },
  ];

  return (
    <>
      <span className="worn-looks__title">{t('lookStore.worn.title')}</span>
      {rows.map((row) => {
        const label = t(row.label);
        const pack =
          row.packId === undefined ? undefined : ownedLookPack(row.packId);
        const { part } = row;
        const takeOff = part
          ? () => takeOffPiece(part, theme)
          : () => takeOffWindowTheme();
        const themes = !pack && part ? themeBringing(part, theme) : undefined;
        let keyLabel: string | undefined;
        if (pack) {
          keyLabel = t('lookStore.worn.takeOff', {
            name: lookPackName(pack.names, locale),
          });
        } else if (themes) {
          keyLabel = t('lookStore.worn.themePart', {
            name: lookPackName(themes.names, locale),
          });
        }
        return (
          <Fragment key={row.key}>
            {row.key === 'sliders' && (
              <div className="worn-looks__rule" aria-hidden="true" />
            )}
            <div className="menu-preference">
              <Glyph name={row.glyph} className="menu-preference__icon" />
              <span className="menu-preference__label">{label}</span>
              <span className="worn-looks__control">
                <button
                  type="button"
                  role="menuitem"
                  className="worn-looks__choose"
                  title={t('lookStore.worn.choose')}
                  aria-label={`${label}: ${t('lookStore.worn.choose')}`}
                  onClick={() => {
                    // On the shelf of the look's own kind: a theme's graph
                    // look, knob or slider opens the theme, under Window
                    // themes.
                    onChoose(
                      pack ? shelfOfKind(pack.kind) : row.place,
                      pack?.id,
                    );
                  }}
                >
                  <WornThumb row={row} listing={listing} />
                  <span className={`worn-looks__name${pack ? '' : ' is-own'}`}>
                    {pack
                      ? lookPackName(pack.names, locale)
                      : t('lookStore.worn.own')}
                  </span>
                </button>
                {/* The cross keeps its place when there is nothing to take
                    off, so the names line up row under row; an empty place,
                    not a disabled key, or the menu's arrows would stop on it. */}
                {keyLabel !== undefined ? (
                  <button
                    type="button"
                    role="menuitem"
                    className={`worn-looks__off${pack ? '' : ' is-way-back'}`}
                    aria-label={keyLabel}
                    title={keyLabel}
                    onClick={takeOff}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      {pack ? (
                        <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                      ) : (
                        <path d="M3.6 8.6a4.5 4.5 0 1 0 1.5-4M3.4 2.4v2.9h2.9" />
                      )}
                    </svg>
                  </button>
                ) : (
                  <span
                    className="worn-looks__off is-empty"
                    aria-hidden="true"
                  />
                )}
              </span>
            </div>
            {row.key === 'theme' && (
              <>
                <ThemeShowRow />
                {themeColours}
              </>
            )}
            {row.key === 'sliders' && (
              <>
                <SliderMenuChoices />
                <div className="worn-looks__rule" aria-hidden="true" />
              </>
            )}
          </Fragment>
        );
      })}
    </>
  );
};

export default WornLooksSection;
