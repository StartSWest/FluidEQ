/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { lookPackName } from '../../common/lookPack';
import {
  lookIsNew,
  previewsForSide,
  type ILookListing,
} from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import { LookPicture, LookTerms, kindKeyOf } from './LookParts';

/** Where a card of the deck lies: in front, or behind it to one side. */
type TDeckPlace = 'front' | 'right' | 'left';

/**
 * The card `at` of `count`, with `front` in front: the next one lies to its
 * right and the one after to its left, so pressing through them turns the
 * deck one way round.
 */
export const deckPlace = (
  at: number,
  front: number,
  count: number,
): TDeckPlace => {
  const after = (at - front + count) % count;
  if (after === 0) {
    return 'front';
  }
  return after === 1 ? 'right' : 'left';
};

/**
 * The Store's front: its newest looks as a deck of three across the whole
 * shelf, one in front with its name, its price and the way to its page, the
 * other two behind it to either side (Ivan, 2026-12-13: "I want nice width
 * card with perhaps 3 card deck feature, something really nice"; the one
 * look alone was first too big, then a card too small to be a front).
 *
 * A card behind comes to the front when pressed; the one in front opens its
 * page. Nothing turns by itself: the deck moves only under a hand.
 */
export default function FeaturedDeck({
  looks,
  onOpen,
}: {
  looks: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  // Each card's picture for the window it is on (`lookPictureSide.ts`).
  const side = useLightWindow() ? 'light' : 'dark';
  const [chosen, setChosen] = useState(0);
  // The listing can shorten under an open Store: never a front that is gone.
  const front = Math.min(chosen, looks.length - 1);
  const look = looks[front];
  if (!look) {
    return null;
  }
  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  return (
    <section
      className="look-deck"
      aria-label={t('lookStore.featured.title')}
      data-count={looks.length}
    >
      <div className="look-deck__words">
        <div className="look-deck__kind">
          {kindKey && <span className="eyebrow">{t(kindKey)}</span>}
          {lookIsNew(look, Date.now()) && (
            <span className="look-deck__new">{t('lookStore.new')}</span>
          )}
        </div>
        {/* Said again as the deck turns, for whoever cannot see it turn. */}
        <h3 className="look-deck__name" aria-live="polite">
          {name}
        </h3>
        <div className="look-page__price">
          <LookTerms look={look} />
        </div>
        <div className="look-page__keys">
          <button
            type="button"
            className="button small"
            onClick={() => onOpen(look.id)}
          >
            {t('lookStore.open', { name })}
          </button>
        </div>
        {looks.length > 1 && (
          <div className="look-deck__dots">
            {looks.map((each, at) => (
              <button
                key={each.id}
                type="button"
                className="look-deck__dot"
                aria-pressed={at === front}
                aria-label={lookPackName(each.names, locale)}
                onClick={() => setChosen(at)}
              />
            ))}
          </div>
        )}
      </div>
      <div className="look-deck__stage">
        {looks.map((each, at) => {
          const place = deckPlace(at, front, looks.length);
          const eachName = lookPackName(each.names, locale);
          return (
            <button
              key={each.id}
              type="button"
              className="look-deck__card"
              data-place={place}
              aria-label={
                place === 'front'
                  ? t('lookStore.open', { name: eachName })
                  : eachName
              }
              onClick={() =>
                place === 'front' ? onOpen(each.id) : setChosen(at)
              }
            >
              <LookPicture
                pack={each.id}
                preview={previewsForSide(each.previews, side)[0]}
                kind={each.kind}
                fill
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
