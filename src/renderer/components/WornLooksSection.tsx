/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import { lookPackName } from '../../common/lookPack';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import type { TPlusPlace } from '../plus/plusNavigation';
import { ownedLookPack } from '../store/lookStoreState';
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

interface IWornRow {
  key: string;
  glyph: TCommunityGlyph;
  label: TranslationKey;
  /** The Store pack worn for it, by id; none when the app's own is worn. */
  packId: string | undefined;
  place: TPlusPlace;
  takeOff: () => void;
}

/** What a row is wearing, read from the Store's pack. */
function WornValue({ packId }: { packId: string | undefined }) {
  const { t, locale } = useTranslation();
  const pack = packId === undefined ? undefined : ownedLookPack(packId);
  return (
    <span className={`worn-looks__name${pack ? '' : ' is-own'}`}>
      {pack ? lookPackName(pack.names, locale) : t('lookStore.worn.own')}
    </span>
  );
}

/**
 * The looks from the Store the window wears, one row each, in the actions
 * menu's look column (Ivan, 2026-12-14: "a way to remove the looks in the
 * main menu ... options for choosing look or removing skins, sliders,
 * knobs"). Each row names what is worn, its name opens the Store where more
 * of that kind are, and its cross takes it off: back to FluidEQ's own, the
 * window theme with everything it put on that is still on
 * (`takeOffWindowTheme`). Nothing to take off, no cross: the row only says
 * FluidEQ's own is worn.
 */
const WornLooksSection = ({
  onChoose,
}: {
  onChoose: (place: TPlusPlace) => void;
}) => {
  const { t, locale } = useTranslation();
  const { rack, theme } = useWornLooks();
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const lookId = useSelectedLookId();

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
      <div className="actions-menu__prefs-rule" />
      <span className="worn-looks__title">{t('lookStore.worn.title')}</span>
      {rows.map((row) => {
        const label = t(row.label);
        const pack =
          row.packId === undefined ? undefined : ownedLookPack(row.packId);
        return (
          <div key={row.key} className="menu-preference">
            <Glyph name={row.glyph} className="menu-preference__icon" />
            <span className="menu-preference__label">{label}</span>
            <span className="worn-looks__control">
              <button
                type="button"
                role="menuitem"
                className="worn-looks__choose"
                title={t('lookStore.worn.choose')}
                aria-label={`${label}: ${t('lookStore.worn.choose')}`}
                onClick={() => onChoose(row.place)}
              >
                <WornValue packId={row.packId} />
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
                <span className="worn-looks__off is-empty" aria-hidden="true" />
              )}
            </span>
          </div>
        );
      })}
    </>
  );
};

export default WornLooksSection;
