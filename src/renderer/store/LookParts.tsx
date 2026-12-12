/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { CSSProperties } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName } from '../../common/lookPack';
import type {
  ILookListing,
  ILookPreviewRef,
  TLookListingKind,
} from '../../common/lookStore';
import Glyph from '../community/Glyph';
import { creditsText } from '../plus/credits';
import { useTranslation } from '../utils/I18nContext';
import { useLookStore } from './lookStoreState';
import { useLookPreview } from './useLookPreview';

/** What each kind of look is called on its card and its page. */
export const LOOK_KIND_KEY: Record<
  Exclude<TLookListingKind, 'controls'>,
  TranslationKey
> = {
  rack: 'lookStore.kind.rack',
  theme: 'lookStore.kind.theme',
  newer: 'lookStore.kind.newer',
};

export const kindKeyOf = (
  kind: TLookListingKind,
): TranslationKey | undefined =>
  kind === 'controls' ? undefined : LOOK_KIND_KEY[kind];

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
  const style: CSSProperties | undefined =
    preview && !fill
      ? { aspectRatio: `${preview.width} / ${preview.height}` }
      : undefined;
  return (
    <span
      className={`look-picture${fill ? ' look-picture--fill' : ''}${className ? ` ${className}` : ''}`}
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

/** A look's price, or the word that it is the account's. */
export function LookPrice({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const { newer } = useLookStore();
  if (look.owned && (look.kind === 'newer' || newer.includes(look.id))) {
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
  return (
    <span className="look-price">
      <Glyph name="credit" />
      {creditsText(t, locale, look.price)}
    </span>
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
  return (
    <article className="gallery-card look-card">
      <button
        type="button"
        className="gallery-card__thumb look-card__thumb"
        aria-label={t('lookStore.open', { name })}
        onClick={() => onOpen(look.id)}
      >
        <LookPicture pack={look.id} preview={look.previews[0]} fill />
        {kindKey && <span className="gallery-card__tag">{t(kindKey)}</span>}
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
          <LookPrice look={look} />
          {!look.owned && (
            <span className="look-chip look-chip--forever">
              {t('lookStore.buy.keep')}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
