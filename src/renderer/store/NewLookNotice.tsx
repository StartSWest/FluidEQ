/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import { lookPackName } from '../../common/lookPack';
import {
  lookInPlus,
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
import { plusDateText } from './LookParts';
import { requestLookPage, useLookStore } from './lookStoreState';
import { shelfOfKind } from './StoreLooks';

/**
 * A look new in the Store, said once (Ivan, 2026-12-12: every new look is
 * sold first and joins Plus on its date, with "one quiet notice per look").
 * Quiet: one a run, after every other notice, in the corner, taking no
 * focus; put away or followed, it is told for good. The day it joins Plus
 * is said beside its price, so buying now is a choice, never a pressure.
 */

/** The looks already told, in this window's own storage: losing it only tells them again. */
const TOLD_KEY = 'fluideq.store.looksTold';

const readTold = (): string[] => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(TOLD_KEY) ?? '[]',
    );
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
};

const writeTold = (told: string[]) => {
  try {
    window.localStorage.setItem(TOLD_KEY, JSON.stringify(told));
  } catch {
    // Storage refused: it is told again next run, which is all that is lost.
  }
};

/**
 * One a run: the next new look waits for the next start. The window's
 * session storage lives exactly as long as the window, so a reload keeps it
 * and a new start begins empty.
 */
const RUN_KEY = 'fluideq.store.lookToldThisRun';

const toldThisRun = (): boolean => {
  try {
    return window.sessionStorage.getItem(RUN_KEY) === '1';
  } catch {
    return false;
  }
};

const markToldThisRun = () => {
  try {
    window.sessionStorage.setItem(RUN_KEY, '1');
  } catch {
    // Storage refused: the next new look may speak this run too.
  }
};

/** What the notice says under the look's name. */
function Line({ look }: { look: ILookListing }) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
  if (lookIsTheirs(look, plusMember, now)) {
    return <p>{t('lookStore.notice.yours')}</p>;
  }
  if (!lookInPlus(look, now) && look.plusFrom !== undefined) {
    return (
      <p>
        {t('lookStore.plus.soon', {
          date: plusDateText(locale, look.plusFrom),
        })}
      </p>
    );
  }
  return (
    <p>
      {creditsText(t, locale, look.price)} · {t('lookStore.buy.keep')}
    </p>
  );
}

export default function NewLookNotice() {
  const { t, locale } = useTranslation();
  const { known, listing } = useLookStore();
  const [told, setTold] = useState(readTold);
  const [quiet, setQuiet] = useState(toldThisRun);
  const now = Date.now();
  const look =
    known && !quiet
      ? listing.find((each) => lookIsNew(each, now) && !told.includes(each.id))
      : undefined;
  const isShown = useNoticeTurn('newLook', look !== undefined);
  if (!look || !isShown) {
    return null;
  }
  const putAway = () => {
    const next = [...told, look.id];
    writeTold(next);
    setTold(next);
    markToldThisRun();
    setQuiet(true);
  };
  const see = () => {
    putAway();
    requestLookPage(look.id);
    openPlusPlace(shelfOfKind(look.kind));
    requestPlusTab();
  };
  return (
    <DockedNotice>
      <CompactFrame
        className="new-look-notice"
        tone="accent"
        icon={<Glyph name="store" />}
        title={t('lookStore.notice.title', {
          name: lookPackName(look.names, locale),
        })}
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
              {t('lookStore.notice.see')}
            </button>
          </>
        }
      >
        <Line look={look} />
      </CompactFrame>
    </DockedNotice>
  );
}
