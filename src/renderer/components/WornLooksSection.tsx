/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import {
  Fragment,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import type { TPlusPlace } from '../plus/plusNavigation';
import { LookPicture } from '../store/LookParts';
import { useShownPreviews } from '../store/lookPictureSide';
import { ownedLookPack, useLookStore } from '../store/lookStoreState';
import { shelfOfKind } from '../store/StoreLooks';
import {
  takeOffWindowTheme,
  useWornLooks,
  wearRackSkin,
} from '../store/wornLooks';
import { packIdOf } from '../utils/controlPack';
import { takeOffStoreGraphLook, useSelectedLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { takeOffKnobDesign, useKnobDesign } from '../utils/knobDesign';
import { takeOffSliderHandle, useSliderHandle } from '../utils/sliderHandle';
import { STORE_LOOK_PREFIX, isStoreLookId } from '../utils/storeGraphLooks';
import KnobArt from './controls/KnobArt';
import SliderArt from './controls/SliderArt';

export type TWornControl = 'sliders' | 'knobs';

interface IWornRow {
  key: 'theme' | 'rack' | 'graph' | TWornControl;
  glyph: TCommunityGlyph;
  label: TranslationKey;
  /** The Store pack worn for it, by id; none when the app's own is worn. */
  packId: string | undefined;
  place: TPlusPlace;
  takeOff: () => void;
}

/** A Store look's own picture, on the side the window is (dark or light). */
function WornPicture({ look }: { look: ILookListing }) {
  const [preview] = useShownPreviews(look);
  return (
    <LookPicture
      pack={look.id}
      preview={preview}
      kind={look.kind}
      className="worn-looks__thumb"
      fill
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
 * when FluidEQ's own is worn; for the sliders and the knobs, the Controls
 * picker, which has the app's own, the account's packs and the handles'
 * size, and which this replaced as a row of its own ("remove Controls since
 * now they are inside"). Its cross takes it off: back to FluidEQ's own, the
 * window theme with everything it put on that is still on, its Brightness
 * and Tint included (`takeOffWindowTheme`). Nothing to take off, no cross.
 */
const WornLooksSection = ({
  onChoose,
  onControls,
  focusControl,
  themeColours,
}: {
  /** The Store at the kind's place, on the worn look's own page if there is one. */
  onChoose: (place: TPlusPlace, packId?: string) => void;
  /** Opens the Controls picker, from the key pressed (to measure from). */
  onControls: (from: HTMLElement, control: TWornControl) => void;
  /** The row the picker was opened from, whose key takes the focus back. */
  focusControl?: TWornControl;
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
  const slidersKey = useRef<HTMLButtonElement>(null);
  const knobsKey = useRef<HTMLButtonElement>(null);

  // Before the paint, so the row is never seen without the focus it had
  // when the picker was opened from it.
  useLayoutEffect(() => {
    const key: Partial<
      Record<TWornControl, RefObject<HTMLButtonElement | null>>
    > = { sliders: slidersKey, knobs: knobsKey };
    if (focusControl) {
      key[focusControl]?.current?.focus({ preventScroll: true });
    }
  }, [focusControl]);

  const rows: IWornRow[] = [
    {
      key: 'theme',
      glyph: 'theme',
      label: 'lookStore.kind.theme',
      packId: theme,
      place: 'theme',
      takeOff: takeOffWindowTheme,
    },
    {
      key: 'rack',
      glyph: 'rack',
      label: 'lookStore.part.rack',
      packId: rack,
      place: 'rack',
      takeOff: () => wearRackSkin(undefined),
    },
    {
      key: 'graph',
      glyph: 'graph-style',
      label: 'lookStore.part.graph',
      packId: isStoreLookId(lookId)
        ? lookId.slice(STORE_LOOK_PREFIX.length)
        : undefined,
      place: 'graphs',
      takeOff: takeOffStoreGraphLook,
    },
    {
      key: 'sliders',
      glyph: 'slider',
      label: 'lookStore.place.sliders',
      packId: packIdOf(handle),
      place: 'sliders',
      takeOff: takeOffSliderHandle,
    },
    {
      key: 'knobs',
      glyph: 'knob',
      label: 'lookStore.place.knobs',
      packId: packIdOf(design),
      place: 'knobs',
      takeOff: takeOffKnobDesign,
    },
  ];

  return (
    <>
      <span className="worn-looks__title">{t('lookStore.worn.title')}</span>
      {rows.map((row) => {
        const label = t(row.label);
        const pack =
          row.packId === undefined ? undefined : ownedLookPack(row.packId);
        const isControl = row.key === 'sliders' || row.key === 'knobs';
        let keyRef: RefObject<HTMLButtonElement | null> | undefined;
        if (row.key === 'sliders') {
          keyRef = slidersKey;
        } else if (row.key === 'knobs') {
          keyRef = knobsKey;
        }
        return (
          <Fragment key={row.key}>
            <div className="menu-preference">
              <Glyph name={row.glyph} className="menu-preference__icon" />
              <span className="menu-preference__label">{label}</span>
              <span className="worn-looks__control">
                <button
                  ref={keyRef}
                  type="button"
                  role="menuitem"
                  aria-haspopup={isControl ? 'true' : undefined}
                  className="worn-looks__choose"
                  title={t('lookStore.worn.choose')}
                  aria-label={`${label}: ${t('lookStore.worn.choose')}`}
                  onClick={(event) => {
                    if (row.key === 'sliders' || row.key === 'knobs') {
                      onControls(event.currentTarget, row.key);
                      return;
                    }
                    // On the shelf of the look's own kind: a theme's graph
                    // look opens the theme, under Window themes.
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
                {pack ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="worn-looks__off"
                    aria-label={t('lookStore.worn.takeOff', {
                      name: lookPackName(pack.names, locale),
                    })}
                    title={t('lookStore.worn.takeOff', {
                      name: lookPackName(pack.names, locale),
                    })}
                    onClick={row.takeOff}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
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
            {row.key === 'theme' && themeColours}
          </Fragment>
        );
      })}
    </>
  );
};

export default WornLooksSection;
