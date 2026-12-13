/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties, ReactElement } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName } from '../../common/lookPack';
import {
  lookInPlus,
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
  type ILookPreviewRef,
  type TLookListingKind,
} from '../../common/lookStore';
import Glyph from '../community/Glyph';
import { creditsText } from '../plus/credits';
import PlusMark from '../plus/PlusMark';
import { useTranslation } from '../utils/I18nContext';
import { useLookStore } from './lookStoreState';
import {
  followsAccent,
  useAccentTurn,
  useShownPreviews,
} from './lookPictureSide';
import { useLookPreview } from './useLookPreview';

/** What each kind of look is called on its card and its page. */
export const LOOK_KIND_KEY: Record<TLookListingKind, TranslationKey> = {
  rack: 'lookStore.kind.rack',
  theme: 'lookStore.kind.theme',
  knob: 'lookStore.part.knob',
  slider: 'lookStore.part.slider',
  graph: 'lookStore.part.graph',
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
  kind,
  className,
  fill = false,
}: {
  pack: string;
  preview: ILookPreviewRef | undefined;
  /** The look's kind: a knob's or a slider's picture wears the window's accent. */
  kind?: TLookListingKind;
  className?: string;
  /** Cover the box it is given instead of keeping its own shape. */
  fill?: boolean;
}) {
  const url = useLookPreview(pack, preview);
  const turn = useAccentTurn();
  const tinted = followsAccent(kind, preview) && turn !== 0;
  const style: CSSProperties = {
    ...(preview && !fill
      ? { aspectRatio: `${preview.width} / ${preview.height}` }
      : {}),
    ...(tinted ? ({ '--look-turn': `${turn}deg` } as CSSProperties) : {}),
  };
  return (
    <span
      className={`look-picture${fill ? ' look-picture--fill' : ''}${tinted ? ' is-tinted' : ''}${className ? ` ${className}` : ''}`}
      style={style}
    >
      {url ? (
        <img src={url} alt="" draggable={false} />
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
  if (lookIsTheirs(look, plusMember, now)) {
    beside = null;
  } else if (lookInPlus(look, now)) {
    beside = (
      <span className="look-chip look-chip--plus">
        <PlusMark />
        {t('lookStore.plus.included')}
      </span>
    );
  } else if (look.plusFrom !== undefined) {
    beside = (
      <span className="look-chip look-chip--plus">
        <PlusMark />
        {t('lookStore.plus.joins', {
          date: plusDateText(locale, look.plusFrom),
        })}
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

/** A look in a grid: the gallery's own card, so the Store reads as one place. */
export function LookCard({
  look,
  onOpen,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  const [picture] = useShownPreviews(look);
  return (
    <article className="gallery-card look-card">
      <button
        type="button"
        className="gallery-card__thumb look-card__thumb"
        aria-label={t('lookStore.open', { name })}
        onClick={() => onOpen(look.id)}
      >
        <LookPicture pack={look.id} preview={picture} kind={look.kind} fill />
        {kindKey && <span className="gallery-card__tag">{t(kindKey)}</span>}
        {lookIsNew(look, Date.now()) && (
          <span className="gallery-card__new">{t('lookStore.new')}</span>
        )}
      </button>
      <div className="gallery-card__body">
        <div className="gallery-card__title">
          <button
            type="button"
            className="gallery-card__name look-card__name"
            onClick={() => onOpen(look.id)}
          >
            {name}
          </button>
        </div>
        <div className="gallery-card__foot look-card__foot">
          <LookTerms look={look} />
        </div>
      </div>
    </article>
  );
}
