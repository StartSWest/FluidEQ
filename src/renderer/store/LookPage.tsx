/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName, type TLookPackPart } from '../../common/lookPack';
import {
  lookInPlus,
  lookIsComing,
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
} from '../../common/lookStore';
import { lookItem } from '../../common/storeSteps';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { creditsText } from '../plus/credits';
import { useTranslation } from '../utils/I18nContext';
import BuyLookDialog from './BuyLookDialog';
import GetPlusButton from '../plus/GetPlusButton';
import { noteStoreStep } from '../plus/saleFrom';
import {
  LOOK_WHAT,
  LookPicture,
  LookTerms,
  kindKeyOf,
  plusDateText,
  plusSoonText,
} from './LookParts';
import ThemeShowAdd from '../themeShow/ThemeShowAdd';
import THEME_LINE from './themeLines';
import LookSides, {
  firstForSide,
  groundClass,
  useWindowSide,
} from './LookSides';
import { bringLook } from './lookFetch';
import { useLookStore } from './lookStoreState';
import {
  buyLook,
  useLookWear,
  useWearOnceTheirs,
  type TLookWear,
  wearWhenTheirs,
} from './lookWear';

/** Each part a look brings: its mark and its name. */
const PART: Record<
  TLookPackPart,
  { glyph: TCommunityGlyph; name: TranslationKey }
> = {
  colours: { glyph: 'theme', name: 'lookStore.part.colours' },
  surfaces: { glyph: 'image', name: 'lookStore.part.surfaces' },
  frame: { glyph: 'theme', name: 'lookStore.part.frame' },
  amp: { glyph: 'player', name: 'lookStore.part.amp' },
  rack: { glyph: 'rack', name: 'lookStore.part.rack' },
  knob: { glyph: 'knob', name: 'lookStore.part.knob' },
  slider: { glyph: 'slider', name: 'lookStore.part.slider' },
  pane: { glyph: 'image', name: 'lookStore.part.pane' },
  graph: { glyph: 'graph-style', name: 'lookStore.part.graph' },
  wave: { glyph: 'wave', name: 'lookStore.part.wave' },
  meter: { glyph: 'meter', name: 'lookStore.part.meter' },
  hand: { glyph: 'theme', name: 'lookStore.part.hand' },
  player: { glyph: 'player', name: 'lookStore.part.player' },
  ornaments: { glyph: 'image', name: 'lookStore.part.ornaments' },
  pet: { glyph: 'heart', name: 'lookStore.part.pet' },
};

/** What a look of each kind changes in the window, said under its name. */

/** What comes in a look of several parts, such as a window theme. */
function LookBrings({ parts }: { parts: TLookPackPart[] }) {
  const { t } = useTranslation();
  return (
    <div className="look-brings">
      <span className="look-brings__title">{t('lookStore.brings')}</span>
      <ul className="look-brings__parts">
        {parts.map((part) => (
          <li key={part} className="look-brings__part">
            <Glyph name={PART[part].glyph} />
            {t(PART[part].name)}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * A look of the account's whose file is not here yet. The page asks for it
 * as it opens, says so while it comes, and says it could not come, with a
 * way to try again, rather than waiting for good.
 */
function LookArriving({
  id,
  wear,
}: {
  id: string;
  wear: Extract<TLookWear, { state: 'downloading' }>;
}) {
  const { t } = useTranslation();
  const { bring, failure } = wear;
  // Once as the page opens on it; after a failure, only Try again asks.
  useEffect(() => bringLook(id), [id]);
  if (failure) {
    return (
      <div className="look-page__keys">
        <p className="look-page__note" role="alert">
          {t(
            failure === 'paused'
              ? 'lookStore.page.fetchPaused'
              : 'lookStore.page.fetchFailed',
          )}
        </p>
        <button type="button" className="button small subtle" onClick={bring}>
          {t('lookStore.retry')}
        </button>
      </div>
    );
  }
  return (
    <p className="look-page__note" role="status">
      <span className="store-status__spinner" aria-hidden="true" />
      {t('lookStore.page.downloading')}
    </p>
  );
}

/** What the account can do with a look it has: wear it, or take it off. */
function WearKeys({ look }: { look: ILookListing }) {
  const { t } = useTranslation();
  const wear = useLookWear(look);
  if (wear.state === 'newer') {
    return (
      <p className="look-page__note" role="status">
        {t('lookStore.newer.note')}
      </p>
    );
  }
  if (wear.state === 'downloading') {
    return <LookArriving id={look.id} wear={wear} />;
  }
  if (wear.state === 'worn') {
    return (
      <div className="look-page__keys">
        <span className="look-chip look-chip--owned">
          <Glyph name="check" />
          {t('lookStore.page.worn')}
        </span>
        {wear.takeOff && (
          <button
            type="button"
            className="button small subtle"
            onClick={wear.takeOff}
          >
            {t('lookStore.page.takeOff')}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="look-page__keys">
      <button type="button" className="button small" onClick={wear.wear}>
        {t('lookStore.page.wear')}
      </button>
    </div>
  );
}

/** The Buy key, loud when buying is the way to have it, quiet beside Wear. */
function BuyKey({
  look,
  quiet,
  onBuy,
}: {
  look: ILookListing;
  quiet: boolean;
  onBuy: () => void;
}) {
  const { t, locale } = useTranslation();
  return (
    <button
      type="button"
      className={`button small coin-action${quiet ? ' subtle' : ''}`}
      onClick={onBuy}
    >
      <Glyph name="credit" />
      {t('lookStore.page.buy', {
        credits: creditsText(t, locale, look.price),
      })}
    </button>
  );
}

/**
 * What a look's page offers. Bought or given: Wear, for good. In the
 * account's Plus: Wear while Plus lasts, and Buy, quieter, to keep it; the
 * default theme the same, while it is the default.
 * In Plus but not theirs: Plus first (its free week while on offer), Buy
 * second. Neither: Buy, and when it joins Plus, as days left once near.
 */
function LookKeys({ look, onBuy }: { look: ILookListing; onBuy: () => void }) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
  // Before its day: bought, it comes that day; not yet, buying is the way.
  if (lookIsComing(look, now) && look.opensAt !== undefined) {
    const date = plusDateText(locale, look.opensAt);
    return look.owned ? (
      <p className="look-page__note" role="status">
        {t('lookStore.soon.mine', { date })}
      </p>
    ) : (
      <>
        <div className="look-page__keys">
          <BuyKey look={look} quiet={false} onBuy={onBuy} />
        </div>
        <p className="look-page__note">{t('lookStore.soon.note', { date })}</p>
      </>
    );
  }
  if (look.owned) {
    return (
      <>
        <WearKeys look={look} />
        {!look.onSale && (
          <p className="look-page__note">{t('lookStore.page.offSale')}</p>
        )}
      </>
    );
  }
  if (lookIsTheirs(look, plusMember, now)) {
    return (
      <>
        <WearKeys look={look} />
        <p className="look-page__note">
          {t(
            plusMember && lookInPlus(look, now)
              ? 'lookStore.plus.while'
              : 'lookStore.default.while',
          )}
        </p>
        {look.onSale && (
          <div className="look-page__keys">
            <BuyKey look={look} quiet onBuy={onBuy} />
          </div>
        )}
      </>
    );
  }
  // In Plus and not theirs: Plus is the way to wear it today, so its key
  // leads (it says the free week while that is on offer, and opens the Plus
  // sheet, where the week starts under the terms it shows), and credits, to
  // keep it for good, come second. The file still reaches the computer only
  // once the look is the account's, by Plus or by credits.
  if (lookInPlus(look, now)) {
    return (
      <>
        <div className="look-page__keys">
          {/* The look is put on once the Plus this key opens makes it the
              account's. */}
          <GetPlusButton
            label={t('subscription.get')}
            className="button small"
            onPress={() => wearWhenTheirs(look.id)}
          />
          <BuyKey look={look} quiet onBuy={onBuy} />
        </div>
        <p className="look-page__note">{t('lookStore.page.plusNote')}</p>
      </>
    );
  }
  // Joining Plus later: credits are the way to wear it today, so Buy leads;
  // Plus, beside it and quieter, gives it from its day (Ivan, 2026-12-16:
  // "las perillas deben decir tambien hazte plus").
  const soon = plusSoonText(t, locale, look, now);
  return (
    <>
      <div className="look-page__keys">
        <BuyKey look={look} quiet={false} onBuy={onBuy} />
        {soon !== undefined && !plusMember && (
          <GetPlusButton
            label={t('subscription.get')}
            className="button small subtle"
          />
        )}
      </div>
      {soon !== undefined && <p className="look-page__note">{soon}</p>}
    </>
  );
}

/**
 * A look's page in the Store: the picture in one frame across most of the
 * pane, and beside it, on the page itself, its name and a line about it, its
 * price and the things to press in one row, and under them what it brings and
 * its pictures (the window's two sides for a control or a graph style).
 *
 * The words stood in a card as tall as the picture with the key across its
 * foot (Ivan, 2026-12-14, option A), and beside a theme's picture most of
 * that card was empty: "there is a lot of empty, wasted space", "I don't
 * like the button that is full and the one down on the right" (2026-12-22).
 * What is pressed comes right after what it is, at its own size, and what
 * the look brings has the room that was bare.
 *
 * Buy until it is the account's, then Wear. No trying it on: the look's file
 * reaches the computer only once it is the account's (Ivan, 2026-12-12;
 * FluidEQ is GPL, and a file sent to try is a file anybody keeps).
 */
export default function LookPage({
  look,
  onBack,
}: {
  look: ILookListing;
  onBack: () => void;
}) {
  const { t, locale } = useTranslation();
  const [picked, setPicked] = useState<number>();
  const [buying, setBuying] = useState(false);
  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  const side = useWindowSide();
  const { previews } = look;
  // The picture drawn for this window's side first, until another is picked.
  const shown = Math.min(
    picked ?? firstForSide(previews, side),
    Math.max(0, previews.length - 1),
  );
  const picture = previews[shown];
  useWearOnceTheirs(look);
  // For the Store's anonymous daily counts: a look this account can still get.
  const { plusMember } = useLookStore();
  const mayGet = !lookIsTheirs(look, plusMember, Date.now());
  useEffect(() => {
    if (mayGet) {
      noteStoreStep('opened', lookItem(look.id));
    }
  }, [look.id, mayGet]);

  return (
    <div className="look-page">
      <div className="gallery-pagebar">
        <button
          type="button"
          className="library-hero__button gallery-back"
          onClick={onBack}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M10 3.5 5.5 8l4.5 4.5" />
          </svg>
          {t('lookStore.page.back')}
        </button>
        <span className="gallery-pagebar__title">{name}</span>
      </div>
      <div
        className={`look-page__body${look.kind === 'theme' ? ' look-page__body--theme' : ''}`}
      >
        <div className="look-page__pictures">
          <div className={`look-page__stage look-page__stage--${look.kind}`}>
            <LookPicture
              pack={look.id}
              preview={picture}
              className={`look-page__picture${groundClass(picture, side)}`}
            />
          </div>
        </div>
        <aside className="look-page__side">
          <div className="look-page__head">
            <span className="eyebrow look-page__kind">{t(kindKey)}</span>
            {lookIsNew(look, Date.now()) && (
              <span className="look-page__new">{t('lookStore.new')}</span>
            )}
          </div>
          <h3 className="look-page__name">{name}</h3>
          {look.kind !== 'newer' && (
            <p className="look-page__what">
              {t(
                (look.kind === 'theme' ? THEME_LINE[look.id] : undefined) ??
                  LOOK_WHAT[look.kind],
              )}
            </p>
          )}
          <div className="look-page__deal">
            <div className="look-page__price">
              <LookTerms look={look} />
            </div>
            {/* One row for all there is to press: the keys of what the
                account may do, then the show, and the notes under them
                (`_galleryLookPage.scss`). */}
            <div className="look-page__actions">
              <LookKeys
                look={look}
                onBuy={() => {
                  noteStoreStep('buy', lookItem(look.id));
                  setBuying(true);
                }}
              />
              {look.kind === 'theme' && (
                <ThemeShowAdd look={look} place="page" />
              )}
            </div>
          </div>
          {/* Only a look of several parts lists them: a knob's or a slider's
              one part only said again what the kind above already says
              (Ivan, 2026-12-14: "fix the repeated knob ... just remove that
              ui for the knobs and sliders"). */}
          {look.parts.length > 1 && <LookBrings parts={look.parts} />}
          {previews.length > 1 && (
            <LookSides look={look} shown={shown} onShow={setPicked} />
          )}
          {/* Somebody who has it needs no telling when it comes. */}
          {mayGet && (
            <p className="look-page__about">{t('lookStore.page.photos')}</p>
          )}
        </aside>
      </div>
      {buying && (
        <BuyLookDialog
          look={look}
          onBuy={() => buyLook(look)}
          onClose={() => setBuying(false)}
        />
      )}
    </div>
  );
}
