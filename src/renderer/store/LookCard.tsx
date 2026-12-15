/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { lookPackName } from '../../common/lookPack';
import {
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import LookCardFace from './LookCardFace';
import { kindKeyOf, LookTerms } from './LookParts';
import { useLookStore } from './lookStoreState';
import { useLookWorn } from './lookWorn';

/** Each kind's mark, the one the Store's rail and a look's page give it. */
export const KIND_GLYPH: Record<TLookListingKind, TCommunityGlyph> = {
  theme: 'theme',
  graph: 'graph-style',
  knob: 'knob',
  slider: 'slider',
  wave: 'wave',
  meter: 'meter',
  rack: 'rack',
  newer: 'looks',
};

/**
 * A look in a grid: the gallery's own card, so the Store reads as one place,
 * its picture in the shape of its kind (`LookCardFace`) and the kind named
 * over its name in the kind's own colour. The one the window wears now says
 * so at its foot and wears the accent's ring (Ivan, 2026-12-14: worn mark B
 * of the mockups), so it is found at a glance on its shelf.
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
  // Only a look of the account's can be worn; a stranger's never reads so.
  const { plusMember } = useLookStore();
  const worn = useLookWorn(look) && lookIsTheirs(look, plusMember, Date.now());
  return (
    <article
      className={`gallery-card look-card look-card--${look.kind}${worn ? ' look-card--worn' : ''}`}
    >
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
          {worn ? (
            <span className="look-chip look-chip--worn">
              <Glyph name="check" />
              {t('lookStore.page.worn')}
            </span>
          ) : (
            <LookTerms look={look} />
          )}
        </div>
      </div>
    </article>
  );
}
