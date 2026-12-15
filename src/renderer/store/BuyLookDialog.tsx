/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { TranslationKey } from 'common/i18n';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing, TLookBuyFailure } from '../../common/lookStore';
import DialogFrame from '../components/DialogFrame';
import Glyph from '../community/Glyph';
import { storeFailureKey } from '../plus/CreditPacks';
import { creditsText } from '../plus/credits';
import PackPurchase from '../plus/PackPurchase';
import { refreshSceneStore, useSceneStore } from '../plus/sceneStore';
import { useTranslation } from '../utils/I18nContext';
import useModalKeys from '../utils/useModalKeys';
import { LookPicture, kindKeyOf } from './LookParts';
import useShownPreviews from './lookPictureSide';
import '../styles/Gallery.scss';

/** What a refused buy says, in the scene store's words where they are the same. */
const failureKeyOf = (reason: TLookBuyFailure): TranslationKey => {
  switch (reason) {
    case 'price-changed':
      return 'lookStore.buy.priceChanged';
    case 'unknown-pack':
      return 'lookStore.buy.gone';
    default:
      return storeFailureKey(reason);
  }
};

/**
 * Keeping a look for good, for its credits: the scene's own dialog
 * (`BuySceneDialog`), so buying reads the same everywhere. It asks once,
 * says the credits are spent for good and that this is not Plus, and spends
 * them only on the loud button. Without enough credits it offers the packs
 * right here and pays in the browser; the moment they arrive it is the
 * question again.
 */
export default function BuyLookDialog({
  look,
  onBuy,
  onClose,
}: {
  look: ILookListing;
  onBuy: () => Promise<{ ok: true } | { ok: false; reason: TLookBuyFailure }>;
  /** `bought` once the look is the account's. */
  onClose: (bought: boolean) => void;
}) {
  const { t, locale } = useTranslation();
  const [picture] = useShownPreviews(look);
  const ids = useId();
  const titleId = `${ids}-title`;
  const surfaceRef = useRef<HTMLDivElement>(null);
  // Cancel first: the way out of something that cannot be undone is where
  // Enter lands until somebody chooses otherwise.
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { store, loading, error } = useSceneStore();
  const [buying, setBuying] = useState(false);
  const [failure, setFailure] = useState<TranslationKey>();
  const cancel = useCallback(() => onClose(false), [onClose]);
  useModalKeys(surfaceRef, cancelRef, { busy: buying, onCancel: cancel });
  // The balance is the scene store's, which nothing may have asked for yet
  // when the Store opens on a look rather than on the scenes.
  useEffect(() => {
    if (!store) {
      refreshSceneStore().catch(() => undefined);
    }
  }, [store]);

  const name = lookPackName(look.names, locale);
  const kindKey = kindKeyOf(look.kind);
  const balance = store?.balance ?? 0;
  const canBuy = store !== undefined && balance >= look.price;

  const confirm = () => {
    if (buying) {
      return;
    }
    setBuying(true);
    setFailure(undefined);
    onBuy()
      .then((outcome) => {
        setBuying(false);
        if (outcome.ok || outcome.reason === 'already-owned') {
          onClose(true);
        } else if (outcome.reason !== 'no-credits') {
          setFailure(failureKeyOf(outcome.reason));
        }
        return undefined;
      })
      .catch(() => {
        setBuying(false);
        setFailure('store.error.offline');
      });
  };

  // What is being bought, the same with or without the credits for it: so a
  // look short of credits still shows what it is and what it costs, never a
  // pack page that reads as buying something else (Ivan, 2026-12-15, a pack
  // dialog over a 3-credit graph style saying "You need a credit, each credit
  // keeps a scene": "it needs to clearly say get a package of coins to get
  // much more and show the price of the thing user is buying").
  const receipt = (
    <div className="dialog-frame__group store-receipt">
      <span className="store-receipt__picture look-receipt__picture">
        <LookPicture pack={look.id} preview={picture} fill />
      </span>
      <span className="store-receipt__what">
        <span className="store-receipt__top">
          <span className="store-receipt__name">{name}</span>
          <span className="store-receipt__price">
            <Glyph name="credit" />
            {creditsText(t, locale, look.price)}
          </span>
        </span>
        <span className="store-receipt__keep">
          {kindKey ? `${t(kindKey)} · ` : ''}
          {t('lookStore.buy.keep')}
        </span>
      </span>
    </div>
  );

  let title = t('lookStore.buy.title', { name });
  let lead = t('lookStore.buy.lead');
  let body;
  if (!store) {
    lead = t('store.loading');
    body = (
      <p className="store-status" role="status">
        {loading && (
          <span className="store-status__spinner" aria-hidden="true" />
        )}
        {loading ? t('store.loading') : t(storeFailureKey(error ?? 'server'))}
      </p>
    );
  } else if (canBuy) {
    body = (
      <>
        {receipt}
        <p className="store-balance">
          <Glyph name="credit" />
          {t('store.buy.balance', {
            credits: creditsText(t, locale, balance),
            after: creditsText(t, locale, balance - look.price),
          })}
        </p>
        <p className="store-final">
          <Glyph name="alert" />
          {t('lookStore.buy.notPlus')}
        </p>
        {failure && (
          <p className="gallery-dialog__error" role="alert">
            {t(failure)}
          </p>
        )}
      </>
    );
  } else {
    title = t('lookStore.packs.title', { name });
    lead = t('lookStore.packs.lead', {
      name,
      price: creditsText(t, locale, look.price),
      balance: creditsText(t, locale, balance),
    });
    body = (
      <>
        {receipt}
        <PackPurchase store={store} />
      </>
    );
  }

  return createPortal(
    <div
      className="gallery-dialog-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !buying) {
          cancel();
        }
      }}
    >
      <DialogFrame
        ref={surfaceRef}
        className="gallery-report-dialog store-dialog"
        icon={<Glyph name="store" />}
        title={title}
        titleId={titleId}
        description={<span id={`${ids}-lead`}>{lead}</span>}
        aria-describedby={`${ids}-lead`}
        aria-busy={buying}
        closeLabel={t('support.close')}
        onClose={buying ? undefined : cancel}
        footer={
          <div className="dialog-frame__actions">
            <button
              ref={cancelRef}
              type="button"
              className="button small subtle"
              disabled={buying}
              onClick={cancel}
            >
              {t('store.cancel')}
            </button>
            {canBuy && (
              <button
                type="button"
                className={`button small coin-action${buying ? ' is-running' : ''}`}
                aria-busy={buying}
                disabled={buying}
                onClick={confirm}
              >
                <Glyph name="credit" />
                {buying
                  ? t('lookStore.buy.buying')
                  : t('lookStore.buy.use', {
                      credits: creditsText(t, locale, look.price),
                    })}
              </button>
            )}
          </div>
        }
      >
        {body}
      </DialogFrame>
    </div>,
    document.body,
  );
}
