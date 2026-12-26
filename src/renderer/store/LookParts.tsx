/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, ReactElement } from 'react';
import type { Translate } from 'common/i18n';
import type { TranslationKey } from 'common/i18n/en';
import {
  lookInPlus,
  lookIsComing,
  lookIsTheirs,
  lookPlusDaysLeft,
  type ILookListing,
  type ILookPreviewRef,
  type TLookListingKind,
} from '../../common/lookStore';
import type { TLookPackKind } from '../../common/lookPack';
import { skinPhotoBox } from '../../common/skinPhotos';
import Glyph from '../community/Glyph';
import { creditsText } from '../plus/credits';
import PlusMark from '../plus/PlusMark';
import { useTranslation } from '../utils/I18nContext';
import { pluralCategory } from '../utils/pluralCategory';
import { useLookStore } from './lookStoreState';
import { useLookPreview } from './useLookPreview';

/** What a look of each kind changes, on its page and in its shelf's Plus band. */
export const LOOK_WHAT: Record<TLookPackKind, TranslationKey> = {
  theme: 'lookStore.page.what.theme',
  rack: 'lookStore.page.what.rack',
  knob: 'lookStore.page.what.knob',
  slider: 'lookStore.page.what.slider',
  graph: 'lookStore.page.what.graph',
  wave: 'lookStore.page.what.wave',
  meter: 'lookStore.page.what.meter',
};

/**
 * What this look changes. A DSP skin with a photo of every filter draws each
 * one whole; the skins before them gave the cards a frame and a material.
 */
export const lookWhat = (
  kind: TLookPackKind,
  previews: readonly ILookPreviewRef[],
): TranslationKey =>
  previews.some(({ photo }) => photo !== undefined)
    ? 'lookStore.page.what.rackWhole'
    : LOOK_WHAT[kind];

/** What each kind of look is called on its card and its page. */
export const LOOK_KIND_KEY: Record<TLookListingKind, TranslationKey> = {
  rack: 'lookStore.kind.rack',
  theme: 'lookStore.kind.theme',
  knob: 'lookStore.part.knob',
  slider: 'lookStore.part.slider',
  graph: 'lookStore.part.graph',
  wave: 'lookStore.part.wave',
  meter: 'lookStore.part.meter',
  newer: 'lookStore.kind.newer',
};

export const kindKeyOf = (kind: TLookListingKind): TranslationKey =>
  LOOK_KIND_KEY[kind];

/**
 * One of a look's Store pictures, at its own shape from the first frame: the
 * box is sized by the picture's width and height as the server listed them,
 * so nothing moves when the picture arrives.
 */
export function LookPicture({
  pack,
  preview,
  className,
  fill = false,
}: {
  pack: string;
  preview: ILookPreviewRef | undefined;
  className?: string;
  /** Cover the box it is given instead of keeping its own shape. */
  fill?: boolean;
}) {
  const url = useLookPreview(pack, preview);
  const style: CSSProperties =
    preview && !fill
      ? { aspectRatio: `${preview.width} / ${preview.height}` }
      : {};
  return (
    <span
      className={`look-picture${fill ? ' look-picture--fill' : ''}${className ? ` ${className}` : ''}`}
      style={style}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          style={
            preview?.photo && { objectViewBox: skinPhotoBox(preview.photo) }
          }
        />
      ) : (
        <span className="look-picture__wait" aria-hidden="true" />
      )}
    </span>
  );
}

/** A look's day of joining Plus, as this language writes a short date. */
export const plusDateText = (locale: string, at: number): string =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(
    at,
  );

/**
 * When a look joins Plus, for its chip: the days left once it is near
 * (`lookPlusDaysLeft`), the date further off. Undefined for a look with no
 * Plus day to come.
 */
export const plusJoinsText = (
  t: Translate,
  locale: string,
  look: ILookListing,
  now: number,
): string | undefined => {
  const days = lookPlusDaysLeft(look, now);
  if (days !== undefined) {
    return t(
      `lookStore.plus.joinsIn.${pluralCategory(days, locale)}` as TranslationKey,
      { count: new Intl.NumberFormat(locale).format(days) },
    );
  }
  return look.plusFrom !== undefined && !lookInPlus(look, now)
    ? t('lookStore.plus.joins', { date: plusDateText(locale, look.plusFrom) })
    : undefined;
};

/**
 * The same, as the sentence that puts the choice in view: keep it for good
 * now, or have it in Plus from its day.
 */
export const plusSoonText = (
  t: Translate,
  locale: string,
  look: ILookListing,
  now: number,
): string | undefined => {
  const days = lookPlusDaysLeft(look, now);
  if (days !== undefined) {
    return t(
      `lookStore.plus.soonIn.${pluralCategory(days, locale)}` as TranslationKey,
      { count: new Intl.NumberFormat(locale).format(days) },
    );
  }
  return look.plusFrom !== undefined && !lookInPlus(look, now)
    ? t('lookStore.plus.soon', { date: plusDateText(locale, look.plusFrom) })
    : undefined;
};

/** A look's price, or the word that it is the account's, and how. */
export function LookPrice({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const { newer, plusMember } = useLookStore();
  const now = Date.now();
  if (
    lookIsTheirs(look, plusMember, now) &&
    (look.kind === 'newer' || newer.includes(look.id))
  ) {
    return (
      <span className="look-chip look-chip--newer">
        {t('lookStore.newer.chip')}
      </span>
    );
  }
  if (look.owned) {
    return (
      <span className="look-chip look-chip--owned">{t('lookStore.owned')}</span>
    );
  }
  if (plusMember && lookInPlus(look, now)) {
    return (
      <span className="look-chip look-chip--plus">
        <PlusMark />
        {t('lookStore.plus.yours')}
      </span>
    );
  }
  // Everybody's to wear while it is, and still for sale to keep.
  if (look.isDefault) {
    return (
      <span className="look-chip look-chip--owned">
        {t('lookStore.default.chip')}
      </span>
    );
  }
  return (
    <span className="look-price">
      <Glyph name="credit" />
      {creditsText(t, locale, look.price)}
    </span>
  );
}

/**
 * What a look costs and what that gives, said where its price stands: the
 * price, and beside it the day it joins Plus (premium 0158: every look is
 * sold first and joins Plus on its date), "included in Plus" once it has,
 * or "yours for good" for one that never will. Plus and credits always say
 * which they are.
 */
export function LookTerms({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
  let beside: ReactElement | null = null;
  // Still to come: its day, and whether it is the account's already.
  if (lookIsComing(look, now) && look.opensAt !== undefined) {
    const day = plusDateText(locale, look.opensAt);
    return look.owned ? (
      <span className="look-chip look-chip--owned">
        {t('lookStore.soon.yours', { date: day })}
      </span>
    ) : (
      <>
        <LookPrice look={look} />
        <span className="look-chip look-chip--coming">
          {t('lookStore.soon.on', { date: day })}
        </span>
      </>
    );
  }
  if (lookIsTheirs(look, plusMember, now)) {
    beside = null;
  } else if (lookInPlus(look, now)) {
    beside = (
      <span className="look-chip look-chip--plus">
        <PlusMark />
        {t('lookStore.plus.included')}
      </span>
    );
  } else if (plusJoinsText(t, locale, look, now) !== undefined) {
    beside = (
      <span className="look-chip look-chip--plus">
        <PlusMark />
        {plusJoinsText(t, locale, look, now)}
      </span>
    );
  } else {
    beside = (
      <span className="look-chip look-chip--forever">
        {t('lookStore.buy.keep')}
      </span>
    );
  }
  return (
    <>
      <LookPrice look={look} />
      {beside}
    </>
  );
}
