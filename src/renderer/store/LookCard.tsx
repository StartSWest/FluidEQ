/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPackName } from '../../common/lookPack';
import {
  lookIsNew,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import LookCardFace from './LookCardFace';
import { kindKeyOf, LookTerms } from './LookParts';

/** Each kind's mark, the one the Store's rail and a look's page give it. */
export const KIND_GLYPH: Record<TLookListingKind, TCommunityGlyph> = {
  theme: 'theme',
  graph: 'graph-style',
  knob: 'knob',
  slider: 'slider',
  rack: 'rack',
  newer: 'looks',
};

/**
 * A look in a grid: the gallery's own card, so the Store reads as one place,
 * its picture in the shape of its kind (`LookCardFace`) and the kind named
 * over its name in the kind's own colour.
 */
export default function LookCard({
  look,
  onOpen,
}: {
  look: ILookListing;
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const name = lookPackName(look.names, locale);
  return (
    <article className={`gallery-card look-card look-card--${look.kind}`}>
      <button
        type="button"
        className="gallery-card__thumb look-card__thumb"
        aria-label={t('lookStore.open', { name })}
        onClick={() => onOpen(look.id)}
      >
        <LookCardFace look={look} />
        {lookIsNew(look, Date.now()) && (
          <span className="gallery-card__new">{t('lookStore.new')}</span>
        )}
      </button>
      <div className="gallery-card__body">
        <span className="look-card__kind">
          <Glyph name={KIND_GLYPH[look.kind]} />
          {t(kindKeyOf(look.kind))}
        </span>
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
