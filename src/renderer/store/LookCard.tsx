/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useRef, useState } from 'react';
import { lookPackName } from '../../common/lookPack';
import {
  lookInPlus,
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import type { TSkinPage } from '../../common/skinPhotos';
import { lookItem } from '../../common/storeSteps';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { creditsText } from '../plus/credits';
import GetPlusButton from '../plus/GetPlusButton';
import SaleFrom, { noteStoreStep } from '../plus/saleFrom';
import { useTranslation } from '../utils/I18nContext';
import { useTileAttention } from '../utils/onePlaying';
import BuyLookDialog from './BuyLookDialog';
import LookCardFace from './LookCardFace';
import LookHeart from './LookHeart';
import { kindKeyOf, LookTerms } from './LookParts';
import { useLookStore } from './lookStoreState';
import {
  buyLook,
  useLookWear,
  useWearOnArrival,
  wearFromCard,
  wearWhenHere,
} from './lookWear';
import { useLookWorn } from './lookWorn';
import ThemeShowAdd from '../themeShow/ThemeShowAdd';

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
 * of the mockups), so it is found at a glance on its shelf. One of the
 * account's is put on from its card, and one on sale is bought from it
 * (2026-12-15: "lets add a button to try right there or buy"), the key at the
 * foot's end where a scene's card has its Add.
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
  const theirs = lookIsTheirs(look, plusMember, Date.now());
  const worn = useLookWorn(look) && theirs;
  const wear = useLookWear(look);
  useWearOnArrival(look, wear);
  const [buying, setBuying] = useState(false);
  // A skin's photos go by while its card is pointed at (`RackFace`), and
  // wait at the key: it opens the filter in the photo.
  const { attention, handlers } = useTileAttention();
  const [atKeys, setAtKeys] = useState(false);
  const photo = useRef<TSkinPage | undefined>(undefined);
  const onPhoto = useCallback((page: TSkinPage | undefined) => {
    photo.current = page;
  }, []);
  // With no photo going by, the one the card shows is its first.
  const photoNow = () => photo.current ?? look.previews[0]?.photo?.page;
  // Wear on a look whose file is not here yet asks for it and puts it on as
  // it arrives; disabled only while it is on its way.
  const onWear = (() => {
    if (wear.state === 'ready') {
      return () => wearFromCard(look, wear, photoNow());
    }
    if (wear.state === 'downloading' && !wear.fetching) {
      return () => {
        // One being dressed goes on by itself once it is whole.
        if (wear.dressing === undefined) {
          const page = photoNow();
          wearWhenHere(look.id, (ready) => wearFromCard(look, ready, page));
        }
        wear.bring();
      };
    }
    return undefined;
  })();
  return (
    <article
      className={`gallery-card look-card look-card--${look.kind}${worn ? ' look-card--worn' : ''}`}
      onPointerEnter={handlers.onPointerEnter}
      onPointerLeave={handlers.onPointerLeave}
      onFocus={handlers.onFocus}
      onBlur={handlers.onBlur}
    >
      <button
        type="button"
        className="gallery-card__thumb look-card__thumb"
        aria-label={t('lookStore.open', { name })}
        onClick={() => onOpen(look.id)}
      >
        <LookCardFace
          look={look}
          attention={attention}
          held={atKeys}
          onPhoto={onPhoto}
        />
        {lookIsNew(look, Date.now()) && (
          <span className="gallery-card__new">{t('lookStore.new')}</span>
        )}
      </button>
      {look.kind === 'theme' && <ThemeShowAdd look={look} place="card" />}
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
        <div className="look-card__terms">
          <LookTerms look={look} />
        </div>
        {/* As a scene's card has it, to the pixel: the heart at the foot's
            start and the key at its end, on one line (Ivan, 2026-12-25:
            "tiene que estar igual que en las escenas"). */}
        <div
          className="gallery-card__foot look-card__foot"
          onPointerEnter={() => setAtKeys(true)}
          onPointerLeave={() => setAtKeys(false)}
        >
          <LookHeart look={look} name={name} />
          {/* Where the key to put it on stands on the others: on the line of
              the price it left that place empty and stood under the name by
              itself (Ivan, 2026-12-26: "fix this mess"). */}
          {worn && (
            <span className="look-chip look-chip--worn look-card__key">
              <Glyph name="check" />
              {t('lookStore.page.worn')}
            </span>
          )}
          {!worn && theirs && wear.state !== 'newer' && (
            // Disabled while its file is on its way: the key keeps its place.
            <button
              type="button"
              className="button small subtle look-card__key"
              aria-label={t('lookStore.card.wear', { name })}
              aria-busy={wear.state === 'downloading' && wear.fetching}
              disabled={onWear === undefined}
              onClick={onWear}
            >
              {wear.state === 'downloading' &&
              wear.fetching &&
              wear.dressing !== undefined
                ? new Intl.NumberFormat(locale, { style: 'percent' }).format(
                    wear.dressing,
                  )
                : t('lookStore.page.wear')}
            </button>
          )}
          {/* In Plus and not theirs: Plus is the way to wear it today, so
              the card offers Plus; credits wait on its page, as the quieter
              way (Ivan, 2026-12-16: "las perillas deben decir tambien hazte
              plus"). A member has every look in Plus, so never sees this. */}
          {!theirs && !look.owned && lookInPlus(look, Date.now()) && (
            <SaleFrom place="look-card" item={lookItem(look.id)}>
              <GetPlusButton
                label={t('subscription.get')}
                trialLabel={t('subscription.get')}
                className="button small subtle look-card__key"
              />
            </SaleFrom>
          )}
          {!theirs &&
            !look.owned &&
            look.onSale &&
            !lookInPlus(look, Date.now()) && (
              <button
                type="button"
                className="button small subtle coin-action look-card__key"
                aria-label={t('lookStore.card.buyName', {
                  name,
                  credits: creditsText(t, locale, look.price),
                })}
                onClick={() => {
                  noteStoreStep('buy', lookItem(look.id));
                  setBuying(true);
                }}
              >
                <Glyph name="credit" />
                {t('lookStore.card.buy')}
              </button>
            )}
        </div>
      </div>
      {buying && (
        <SaleFrom place="look-card" item={lookItem(look.id)}>
          <BuyLookDialog
            look={look}
            onBuy={() => buyLook(look)}
            onClose={() => setBuying(false)}
          />
        </SaleFrom>
      )}
    </article>
  );
}
