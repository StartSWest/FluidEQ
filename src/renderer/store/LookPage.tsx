/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { TranslationKey } from 'common/i18n/en';
import { lookPackName, type TLookPackPart } from '../../common/lookPack';
import type { ILookListing, TLookBuyFailure } from '../../common/lookStore';
import Glyph, { type TCommunityGlyph } from '../community/Glyph';
import { creditsText } from '../plus/credits';
import { packChoice } from '../utils/controlPack';
import { useTranslation } from '../utils/I18nContext';
import { setKnobDesign, useKnobDesign } from '../utils/knobDesign';
import { setSliderHandle, useSliderHandle } from '../utils/sliderHandle';
import BuyLookDialog from './BuyLookDialog';
import { LookPicture, LookPrice, kindKeyOf } from './LookParts';
import { refreshLookStore, useLookStore } from './lookStoreState';
import { useWornLooks, wearRackSkin, wearWindowTheme } from './wornLooks';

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
  rack: { glyph: 'rack', name: 'lookStore.part.rack' },
  knob: { glyph: 'knob', name: 'lookStore.part.knob' },
  slider: { glyph: 'slider', name: 'lookStore.part.slider' },
};

/** A look that is more than one thing, a theme above all: what comes in it. */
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
 * Wearing a knob's or a slider's pack: its knob and its handle, whichever it
 * brings, in place of the app's own; taken off, the app's own come back.
 */
const useWornControls = (id: string) => {
  const { packs } = useLookStore();
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const recipe = packs.find((pack) => pack.id === id)?.controls;
  const choice = packChoice(id);
  const isWorn =
    (recipe?.knob !== undefined && design === choice) ||
    (recipe?.slider !== undefined && handle === choice);
  return {
    isWorn,
    wear: () => {
      if (recipe?.knob) {
        setKnobDesign(choice);
      }
      if (recipe?.slider) {
        setSliderHandle(choice);
      }
    },
    takeOff: () => {
      if (design === choice) {
        setKnobDesign('classic');
      }
      if (handle === choice) {
        setSliderHandle('rect');
      }
    },
  };
};

/** What the account can do with a look it has: wear it, or take it off. */
function WearKeys({ look }: { look: ILookListing }) {
  const { t } = useTranslation();
  const { packs, newer } = useLookStore();
  const worn = useWornLooks();
  const controls = useWornControls(look.id);
  // Drawn by a newer FluidEQ: said, and never worn here, where it would draw wrong.
  if (look.kind === 'newer' || newer.includes(look.id)) {
    return (
      <p className="look-page__note" role="status">
        {t('lookStore.newer.note')}
      </p>
    );
  }
  const here = packs.some((pack) => pack.id === look.id);
  if (!here) {
    return (
      <p className="look-page__note" role="status">
        <span className="store-status__spinner" aria-hidden="true" />
        {t('lookStore.page.downloading')}
      </p>
    );
  }
  const isControls = look.kind === 'knob' || look.kind === 'slider';
  let isWorn = worn.rack === look.id;
  if (look.kind === 'theme') {
    isWorn = worn.theme === look.id;
  } else if (isControls) {
    isWorn = controls.isWorn;
  }
  if (isWorn) {
    return (
      <div className="look-page__keys">
        <span className="look-chip look-chip--owned">
          <Glyph name="check" />
          {t('lookStore.page.worn')}
        </span>
        {look.kind !== 'theme' && (
          <button
            type="button"
            className="button small subtle"
            onClick={() =>
              isControls ? controls.takeOff() : wearRackSkin(undefined)
            }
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
          } else if (isControls) {
            controls.wear();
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

/**
 * A look's page in the Store: its pictures, FluidEQ's own window wearing
 * it, and what it is; Buy until it is the account's, then Wear. No trying
 * it on: the look's file reaches the computer only once it is the
 * account's (Ivan, 2026-12-12; FluidEQ is GPL, and a file sent to try is a
 * file anybody keeps).
 */
export default function LookPage({
  look,
  onBack,
}: {
  look: ILookListing;
  onBack: () => void;
}) {
  const { t, locale } = useTranslation();
  const [shown, setShown] = useState(0);
  const [buying, setBuying] = useState(false);
  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  const picture =
    look.previews[Math.min(shown, Math.max(0, look.previews.length - 1))];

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
          <LookPicture
            pack={look.id}
            preview={picture}
            className="look-page__picture"
          />
          {look.previews.length > 1 && (
            <div className="look-page__thumbs" role="group" aria-label={name}>
              {look.previews.map((preview, index) => (
                <button
                  key={preview.sha12}
                  type="button"
                  className={`look-page__thumb${index === shown ? ' is-on' : ''}`}
                  aria-pressed={index === shown}
                  aria-label={t('lookStore.page.photo', {
                    number: String(index + 1),
                    count: String(look.previews.length),
                  })}
                  onClick={() => setShown(index)}
                >
                  <LookPicture pack={look.id} preview={preview} fill />
                </button>
              ))}
            </div>
          )}
        </div>
        <aside className="look-page__side">
          <span className="eyebrow look-page__kind">{t(kindKey)}</span>
          <h3 className="look-page__name">{name}</h3>
          <p className="look-page__about">{t('lookStore.page.photos')}</p>
          {look.parts.length > 1 && <LookBrings parts={look.parts} />}
          <div className="look-page__price">
            <LookPrice look={look} />
            {!look.owned && (
              <span className="look-chip look-chip--forever">
                {t('lookStore.buy.keep')}
              </span>
            )}
          </div>
          {look.owned ? (
            <>
              <WearKeys look={look} />
              {!look.onSale && (
                <p className="look-page__note">{t('lookStore.page.offSale')}</p>
              )}
            </>
          ) : (
            <div className="look-page__keys">
              <button
                type="button"
                className="button small coin-action"
                onClick={() => setBuying(true)}
              >
                <Glyph name="credit" />
                {t('lookStore.page.buy', {
                  credits: creditsText(t, locale, look.price),
                })}
              </button>
            </div>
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
