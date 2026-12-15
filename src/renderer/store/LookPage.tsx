/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import {
  lookPackName,
  type TLookPackKind,
  type TLookPackPart,
} from '../../common/lookPack';
import {
  lookInPlus,
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
  type TLookBuyFailure,
} from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { creditsText } from '../plus/credits';
import { useTranslation } from '../utils/I18nContext';
import { setGraphLook } from '../utils/graphStyle';
import { storeLookId, useStoreGraphLooks } from '../utils/storeGraphLooks';
import BuyLookDialog from './BuyLookDialog';
import { LookPicture, LookTerms, kindKeyOf, plusDateText } from './LookParts';
import LookSides, {
  firstForSide,
  groundClass,
  useWindowSide,
} from './LookSides';
import { refreshLookStore, useLookStore } from './lookStoreState';
import { useLookWorn, useWornControls } from './lookWorn';
import { wearInstrument } from './wornInstruments';
import { wearRackSkin, wearWindowTheme } from './wornLooks';

const buyLook = async (
  look: ILookListing,
): Promise<{ ok: true } | { ok: false; reason: TLookBuyFailure }> => {
  const api = window.electron?.ipcRenderer;
  if (!api?.buyLookPack) {
    return { ok: false, reason: 'unavailable' };
  }
  const outcome = await api.buyLookPack(look.id, look.price);
  if (outcome.ok) {
    await refreshLookStore();
  }
  return outcome.ok ? { ok: true } : outcome;
};

/** Each part a look brings: its mark and its name. */
const PART: Record<
  TLookPackPart,
  { glyph: TCommunityGlyph; name: TranslationKey }
> = {
  colours: { glyph: 'theme', name: 'lookStore.part.colours' },
  surfaces: { glyph: 'image', name: 'lookStore.part.surfaces' },
  amp: { glyph: 'player', name: 'lookStore.part.amp' },
  rack: { glyph: 'rack', name: 'lookStore.part.rack' },
  knob: { glyph: 'knob', name: 'lookStore.part.knob' },
  slider: { glyph: 'slider', name: 'lookStore.part.slider' },
  pane: { glyph: 'image', name: 'lookStore.part.pane' },
  graph: { glyph: 'graph-style', name: 'lookStore.part.graph' },
  wave: { glyph: 'wave', name: 'lookStore.part.wave' },
  meter: { glyph: 'meter', name: 'lookStore.part.meter' },
};

/** What a look of each kind changes in the window, said under its name. */
const WHAT: Record<TLookPackKind, TranslationKey> = {
  theme: 'lookStore.page.what.theme',
  rack: 'lookStore.page.what.rack',
  knob: 'lookStore.page.what.knob',
  slider: 'lookStore.page.what.slider',
  graph: 'lookStore.page.what.graph',
  wave: 'lookStore.page.what.wave',
  meter: 'lookStore.page.what.meter',
};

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

/** What the account can do with a look it has: wear it, or take it off. */
function WearKeys({ look }: { look: ILookListing }) {
  const { t } = useTranslation();
  const { packs, newer } = useLookStore();
  const controls = useWornControls(look.id);
  const isWorn = useLookWorn(look);
  const graphLooks = useStoreGraphLooks();
  const graphId = storeLookId(look.id);
  const here = packs.some((pack) => pack.id === look.id);
  // A graph style on a form this app does not draw is a newer FluidEQ's too.
  const graphTooNew =
    look.kind === 'graph' &&
    here &&
    !graphLooks.some((each) => each.id === graphId);
  // Drawn by a newer FluidEQ: said, and never worn here, where it would draw wrong.
  if (look.kind === 'newer' || newer.includes(look.id) || graphTooNew) {
    return (
      <p className="look-page__note" role="status">
        {t('lookStore.newer.note')}
      </p>
    );
  }
  if (!here) {
    return (
      <p className="look-page__note" role="status">
        <span className="store-status__spinner" aria-hidden="true" />
        {t('lookStore.page.downloading')}
      </p>
    );
  }
  const isControls = look.kind === 'knob' || look.kind === 'slider';
  const instrument =
    look.kind === 'wave' || look.kind === 'meter' ? look.kind : undefined;
  if (isWorn) {
    return (
      <div className="look-page__keys">
        <span className="look-chip look-chip--owned">
          <Glyph name="check" />
          {t('lookStore.page.worn')}
        </span>
        {/* A theme or a graph style is changed for another, never taken off to nothing. */}
        {look.kind !== 'theme' && look.kind !== 'graph' && (
          <button
            type="button"
            className="button small subtle"
            onClick={() => {
              if (instrument) {
                wearInstrument(instrument, undefined);
              } else if (isControls) {
                controls.takeOff();
              } else {
                wearRackSkin(undefined);
              }
            }}
          >
            {t('lookStore.page.takeOff')}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="look-page__keys">
      <button
        type="button"
        className="button small"
        onClick={() => {
          if (look.kind === 'theme') {
            wearWindowTheme(look.id);
          } else if (look.kind === 'graph') {
            setGraphLook(graphId);
          } else if (isControls) {
            controls.wear();
          } else if (instrument) {
            wearInstrument(instrument, look.id);
          } else {
            wearRackSkin(look.id);
          }
        }}
      >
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
 * account's Plus: Wear while Plus lasts, and Buy, quieter, to keep it.
 * Neither: Buy, and when it joins Plus, or that Plus members have it.
 */
function LookKeys({ look, onBuy }: { look: ILookListing; onBuy: () => void }) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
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
        <p className="look-page__note">{t('lookStore.plus.while')}</p>
        {look.onSale && (
          <div className="look-page__keys">
            <BuyKey look={look} quiet onBuy={onBuy} />
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <div className="look-page__keys">
        <BuyKey look={look} quiet={false} onBuy={onBuy} />
      </div>
      {lookInPlus(look, now) && (
        <p className="look-page__note">{t('lookStore.plus.members')}</p>
      )}
      {!lookInPlus(look, now) && look.plusFrom !== undefined && (
        <p className="look-page__note">
          {t('lookStore.plus.soon', {
            date: plusDateText(locale, look.plusFrom),
          })}
        </p>
      )}
    </>
  );
}

/**
 * A look's page in the Store (Ivan, 2026-12-14, option A: "the picture and a
 * card of the same height, with the key at its foot"): the picture in one
 * frame across most of the pane, and beside it a card as tall as it, with
 * what the look is and changes, what it brings, its pictures (the window's
 * two sides for a control or a graph style) and, at the card's foot under a
 * rule, its price and the one thing to press: Buy until it is the account's,
 * then Wear. No trying it on: the look's file reaches the computer only once
 * it is the account's (Ivan, 2026-12-12; FluidEQ is GPL, and a file sent to
 * try is a file anybody keeps).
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
      <div className="look-page__body">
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
            <p className="look-page__what">{t(WHAT[look.kind])}</p>
          )}
          {/* Only a look of several parts lists them: a knob's or a slider's
              one part only said again what the kind above already says
              (Ivan, 2026-12-14: "fix the repeated knob ... just remove that
              ui for the knobs and sliders"). */}
          {look.parts.length > 1 && <LookBrings parts={look.parts} />}
          {previews.length > 1 && (
            <LookSides look={look} shown={shown} onShow={setPicked} />
          )}
          <p className="look-page__about">{t('lookStore.page.photos')}</p>
          <div className="look-page__deal">
            <div className="look-page__price">
              <LookTerms look={look} />
            </div>
            <LookKeys look={look} onBuy={() => setBuying(true)} />
          </div>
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
