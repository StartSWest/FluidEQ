/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import type { TranslationKey } from 'common/i18n';
import type { ILookListing } from '../../common/lookStore';
import { joinedPlusSince } from '../../common/plusNews';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import NewsMailCheck from '../plus/NewsMailCheck';
import { openPlusPlace } from '../plus/plusNavigation';
import { plusOnSale, usePlusSubscription } from '../plus/plusSubscriptionStore';
import { requestPlusTab } from '../plus/plusTabRequest';
import { dismissPlusTrial, usePlusTrial } from '../plus/plusTrialStore';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import { pluralCategory } from '../utils/pluralCategory';
import { markToldThisRun, readTold, writeTold } from './looksTold';
import { useLookStore } from './lookStoreState';
import PlusNewsPicture from './PlusNewsPicture';
import { shelfOfKind } from './StoreLooks';
import '../styles/PlusNewsNotice.scss';

/**
 * The looks that joined Plus since the person last had word of it, while the
 * card that says so is due or up; undefined for everybody else, and then the
 * corner says what it always did (`NewLookNotice`).
 *
 * HELD FROM THE MOMENT IT IS SEEN: main is told then, not when it is put
 * away, so one left standing and closed with the window is not said again at
 * the next start. Main's answer is that there is no news any more, which
 * would take the card from under the reader; what is held outlasts it.
 */
export const usePlusNews = () => {
  const plus = usePlusSubscription();
  const news = usePlusTrial()?.news;
  const { known, listing } = useLookStore();
  const [held, setHeld] = useState<ILookListing[]>();
  const [isGone, setIsGone] = useState(false);
  if (isGone || !plus || plus.subscribed || !plusOnSale(plus)) {
    return undefined;
  }
  const looks =
    held ??
    (news && known
      ? joinedPlusSince(listing, Date.parse(news.since), Date.now())
      : []);
  return looks.length === 0
    ? undefined
    : {
        looks,
        seen: () => {
          if (held === undefined) {
            setHeld(looks);
            writeTold([
              ...new Set([...readTold(), ...looks.map(({ id }) => id)]),
            ]);
            markToldThisRun();
            dismissPlusTrial('news').catch(() => undefined);
          }
        },
        close: () => setIsGone(true),
      };
};

/**
 * WHAT IS NEW IN PLUS, FOR SOMEBODY WHOSE FREE WEEK ENDED (Ivan, 2026-12-25,
 * who picked it over a band in the Store and over their own kept window).
 *
 * The corner's card for a new look in other words and lower than it, in that
 * card's own turn, after every other notice; the pictures stand where its
 * glyph does. It never takes the focus, and says something only when looks
 * joined Plus since the last time (`plusNews.ts`).
 */
export default function PlusNewsNotice({
  looks,
  seen,
  close,
}: NonNullable<ReturnType<typeof usePlusNews>>) {
  const { t, locale } = useTranslation();
  const isShown = useNoticeTurn('newLook', true);
  // Seen once it is drawn in a window somebody can see: one that opens
  // minimised has shown nothing yet.
  useEffect(() => {
    if (!isShown) {
      return undefined;
    }
    const look = () => {
      if (document.visibilityState === 'visible') {
        seen();
      }
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [isShown, seen]);
  if (!isShown) {
    return null;
  }
  const themes = looks.filter(({ kind }) => kind === 'theme').length;
  const count = themes || looks.length;
  const form = pluralCategory(count, locale);
  const see = () => {
    close();
    // A shelf when there is one that holds them all, the Store's front if not.
    const [{ kind }] = looks;
    const isOneKind = themes > 0 || looks.every((look) => look.kind === kind);
    openPlusPlace(isOneKind ? shelfOfKind(kind) : 'featured');
    requestPlusTab();
  };
  return (
    <DockedNotice>
      <CompactFrame
        className="plus-news-notice"
        icon={<PlusNewsPicture looks={looks} />}
        title={t(
          `plusNews.${themes ? 'themes' : 'looks'}.${form}` as TranslationKey,
          { count },
        )}
        titleId="plus-news-notice-title"
        role="dialog"
        aria-modal="false"
        onClose={close}
        closeLabel={t('app.dismiss')}
        actions={
          <>
            <button
              type="button"
              className="button small subtle"
              onClick={() => {
                close();
                dismissPlusTrial('news-off').catch(() => undefined);
              }}
            >
              {t('plusNews.never')}
            </button>
            <button type="button" className="button small" onClick={see}>
              {t(
                looks.length > 1
                  ? 'lookStore.notice.seeAll'
                  : 'lookStore.notice.see',
              )}
            </button>
          </>
        }
      >
        <p>{t(`plusNews.since.${form}` as TranslationKey)}</p>
        <NewsMailCheck place="reminder" label={t('plusNews.mail')} />
      </CompactFrame>
    </DockedNotice>
  );
}
