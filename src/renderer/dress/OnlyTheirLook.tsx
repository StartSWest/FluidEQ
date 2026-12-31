/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import { creditsText } from '../plus/credits';
import BuyLookDialog from '../store/BuyLookDialog';
import { useLookStore } from '../store/lookStoreState';
import { buyLook, useLookWear } from '../store/lookWear';
import { useTranslation } from '../utils/I18nContext';
import { packsOfOutfit } from './wearOutfit';
import { useWeekKept } from './weekStore';

/** The look just bought: put on as soon as its file is here, and said. */
function JustBought({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const wear = useLookWear(look);
  const hasFailed = wear.state === 'downloading' && wear.failure !== undefined;
  useEffect(() => {
    if (wear.state === 'ready') {
      wear.wearHere();
    } else if (
      wear.state === 'downloading' &&
      !wear.fetching &&
      wear.failure === undefined
    ) {
      wear.bring();
    }
  }, [wear]);
  return (
    <>
      <p className="dress-lead" role="status">
        {lookPackName(look.names, locale)} · {t('lookStore.owned')}
      </p>
      {hasFailed && (
        <p className="gallery-dialog__error" role="alert">
          {t('lookStore.page.fetchFailed')}
        </p>
      )}
    </>
  );
}

/** Keeping only the look they wore most of the window in, with credits. */
export default function OnlyTheirLook() {
  const { t, locale } = useTranslation();
  const kept = useWeekKept();
  const { listing } = useLookStore();
  // The look the press was on, held: the listing is asked again while the
  // purchase is answered, and the first one not theirs is then another.
  const [buying, setBuying] = useState<ILookListing>();
  const [bought, setBought] = useState<ILookListing>();
  const worn = kept ? packsOfOutfit(kept.outfit.worn) : [];
  const look = worn
    .map((id) => listing.find((each) => each.id === id))
    .find((each) => each !== undefined && each.onSale && !each.owned);
  if (bought) {
    return <JustBought look={bought} />;
  }
  return (
    <>
      {look && !look.isDefault && (
        <button
          type="button"
          className="button small subtle coin-action"
          onClick={() => setBuying(look)}
        >
          {t('dress.over.only', {
            name: lookPackName(look.names, locale),
            credits: creditsText(t, locale, look.price),
          })}
        </button>
      )}
      {buying && (
        <BuyLookDialog
          look={buying}
          onBuy={() => buyLook(buying)}
          onClose={(isBought) => {
            setBuying(undefined);
            if (isBought) {
              setBought(buying);
            }
          }}
        />
      )}
    </>
  );
}
