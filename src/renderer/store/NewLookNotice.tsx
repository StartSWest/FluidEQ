/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { lookPackName } from '../../common/lookPack';
import {
  lookIsNew,
  lookIsTheirs,
  type ILookListing,
} from '../../common/lookStore';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import Glyph from '../community/Glyph';
import { creditsText } from '../plus/credits';
import { openPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import { LookPicture, plusSoonText } from './LookParts';
import useShownPreviews from './lookPictureSide';
import { markToldThisRun, readTold, toldThisRun, writeTold } from './looksTold';
import { requestLookPage, useLookStore } from './lookStoreState';
import PlusNewsNotice, { usePlusNews } from './PlusNewsNotice';
import { shelfOfKind } from './StoreLooks';
import '../styles/NewLookNotice.scss';

/**
 * A look new in the Store, said once (Ivan, 2026-12-12: every new look is
 * sold first and joins Plus on its date, with "one quiet notice per look").
 * Quiet: one a run, after every other notice, in the corner, taking no
 * focus; put away or followed, it is told for good. The day it joins Plus
 * is said beside its price, so buying now is a choice, never a pressure.
 *
 * WITH ITS PICTURE, AND ONE NOTICE FOR MANY (Ivan, 2026-12-15, a notice that
 * named Cronógrafo and showed a shopping bag: "notifications need to have
 * picture and if there will be a lot of packs perhaps like a notification
 * all in one thing"). One new look shows its Store picture; several new at
 * once are one notice, their first pictures side by side and their names,
 * See them opening Featured, where the newest of each kind stand.
 */

/** How many of several new looks the notice shows a picture of. */
const SHOWN_PICTURES = 3;

/** What the notice says under the look's name. */
function Line({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
  if (lookIsTheirs(look, plusMember, now)) {
    return <p>{t('lookStore.notice.yours')}</p>;
  }
  const soon = plusSoonText(t, locale, look, now);
  if (soon !== undefined) {
    return <p>{soon}</p>;
  }
  return (
    <p>
      {creditsText(t, locale, look.price)} · {t('lookStore.buy.keep')}
    </p>
  );
}

/** A look's Store picture at the notice's size, for the window it is on. */
function NoticePicture({ look }: { look: ILookListing }) {
  const [preview] = useShownPreviews(look);
  return (
    <span className="new-look-notice__picture">
      <LookPicture pack={look.id} preview={preview} fill />
    </span>
  );
}

function NewLooks() {
  const { t, locale } = useTranslation();
  const { known, listing } = useLookStore();
  const [told, setTold] = useState(readTold);
  const [quiet, setQuiet] = useState(toldThisRun);
  const now = Date.now();
  const fresh =
    known && !quiet
      ? listing.filter(
          (each) => lookIsNew(each, now) && !told.includes(each.id),
        )
      : [];
  const [look] = fresh;
  const isShown = useNoticeTurn('newLook', look !== undefined);
  if (!look || !isShown) {
    return null;
  }
  const isMany = fresh.length > 1;
  // Every look the notice speaks of is told with it, so one put away is
  // never followed by the next of the same batch.
  const putAway = () => {
    const next = [...told, ...fresh.map(({ id }) => id)];
    writeTold(next);
    setTold(next);
    markToldThisRun();
    setQuiet(true);
  };
  const see = () => {
    putAway();
    if (isMany) {
      openPlusPlace('featured');
    } else {
      requestLookPage(look.id);
      openPlusPlace(shelfOfKind(look.kind));
    }
    requestPlusTab();
  };
  const shown = fresh.slice(0, SHOWN_PICTURES);
  const names = shown
    .map((each) => lookPackName(each.names, locale))
    .join(', ');
  const more = fresh.length - shown.length;
  return (
    <DockedNotice>
      <CompactFrame
        className="new-look-notice"
        tone="accent"
        icon={<Glyph name="store" />}
        title={
          isMany
            ? t('lookStore.notice.manyTitle', { count: fresh.length })
            : t('lookStore.notice.title', {
                name: lookPackName(look.names, locale),
              })
        }
        titleId="new-look-notice-title"
        role="dialog"
        aria-modal="false"
        onClose={putAway}
        closeLabel={t('app.dismiss')}
        actions={
          <>
            <button
              type="button"
              className="button small subtle"
              onClick={putAway}
            >
              {t('app.dismiss')}
            </button>
            <button type="button" className="button small" onClick={see}>
              {isMany
                ? t('lookStore.notice.seeAll')
                : t('lookStore.notice.see')}
            </button>
          </>
        }
      >
        <span
          className={`new-look-notice__pictures${isMany ? ' is-many' : ''}`}
          aria-hidden="true"
        >
          {shown.map((each) => (
            <NoticePicture key={each.id} look={each} />
          ))}
        </span>
        {isMany ? (
          <p>
            {more > 0
              ? t('lookStore.notice.manyMore', { names, count: more })
              : names}
          </p>
        ) : (
          <Line look={look} />
        )}
      </CompactFrame>
    </DockedNotice>
  );
}

/**
 * The corner's one word about looks: that some are new in the Store, or, to
 * somebody whose free week ended, that some joined Plus since. Never both.
 */
export default function NewLookNotice() {
  const news = usePlusNews();
  return news ? (
    <PlusNewsNotice looks={news.looks} seen={news.seen} close={news.close} />
  ) : (
    <NewLooks />
  );
}
