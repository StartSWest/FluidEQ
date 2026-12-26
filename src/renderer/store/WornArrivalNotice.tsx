/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import Glyph from '../community/Glyph';
import { openPlusPlace } from '../plus/plusNavigation';
import { requestPlusTab } from '../plus/plusTabRequest';
import { useTranslation } from '../utils/I18nContext';
import type { TWorkspaceTab } from '../workspaceTabs';
import { requestLookPage } from './lookStoreState';
import { shelfOfKind } from './StoreLooks';
import { clearWornArrival, useWornArrival } from './wornArrival';
import '../styles/WornArrivalNotice.scss';

/**
 * The way back to the Store after Wear took the window to the page where the
 * look is seen (`wornArrival.ts`): the look's name and "Back to the Store",
 * which reopens its page on its shelf. Shown only on that page, and gone for
 * good once the window has been on it and left it, so it never stands over
 * the Store or another page saying "back".
 */
export default function WornArrivalNotice({
  activeTab,
}: {
  activeTab: TWorkspaceTab;
}) {
  const { t } = useTranslation();
  const arrival = useWornArrival();
  // Whether the window has reached the page yet: Wear asks for it, and a
  // page fetched on first opening arrives a moment after the press.
  const reached = useRef(false);
  const onPage = arrival !== undefined && activeTab === arrival.page;
  useEffect(() => {
    if (arrival === undefined) {
      reached.current = false;
      return;
    }
    if (onPage) {
      reached.current = true;
    } else if (reached.current) {
      reached.current = false;
      clearWornArrival();
    }
  }, [arrival, onPage]);
  if (!arrival || !onPage) {
    return null;
  }
  const back = () => {
    clearWornArrival();
    requestLookPage(arrival.id);
    openPlusPlace(shelfOfKind(arrival.kind));
    requestPlusTab();
  };
  return (
    <DockedNotice>
      <CompactFrame
        className="worn-arrival-notice"
        tone="accent"
        icon={<Glyph name="check" />}
        title={t('lookStore.arrival.title', { name: arrival.name })}
        titleId="worn-arrival-notice-title"
        role="status"
        onClose={clearWornArrival}
        closeLabel={t('app.dismiss')}
        actions={
          <button
            type="button"
            className="button small subtle worn-arrival-notice__back"
            onClick={back}
          >
            <Glyph name="store" />
            {t('lookStore.arrival.back')}
          </button>
        }
      />
    </DockedNotice>
  );
}
