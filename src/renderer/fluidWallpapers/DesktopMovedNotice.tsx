/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import CompactFrame from '../components/CompactFrame';
import { DockedNotice } from '../components/NoticeDock';
import { useTranslation } from '../utils/I18nContext';
import { useNoticeTurn } from '../utils/noticeTurn';
import {
  FluidWallpapersButton,
  FluidWallpapersMark,
} from './FluidWallpapersPointers';

interface IDesktopMovedBridge {
  desktopMovedDue?: () => Promise<unknown>;
  desktopMovedAnswered?: () => Promise<void>;
}

const bridge = (): IDesktopMovedBridge | undefined =>
  window.electron?.ipcRenderer as IDesktopMovedBridge | undefined;

/**
 * Said once to a listener who had a desktop background playing before the
 * update that moved them to FluidWallpapers: their desktop is back to their
 * own Windows background, and nothing says why unless FluidEQ does.
 *
 * Main answers whether it is owed (a record of a monitor showing a scene) and
 * puts that record aside when it is answered either way, so it is said once
 * on this computer, across launches and "Reset all settings" alike. Going to
 * FluidWallpapers is what the notice is for, so that answer wears the loud
 * style and Not now the quiet one.
 */
export default function DesktopMovedNotice() {
  const { t } = useTranslation();
  const [isDue, setIsDue] = useState(false);
  const isShown = useNoticeTurn('desktopMoved', isDue);

  useEffect(() => {
    let isLive = true;
    bridge()
      ?.desktopMovedDue?.()
      .then((due) => {
        if (isLive) {
          setIsDue(due === true);
        }
        return undefined;
      })
      .catch((error: unknown) => {
        // eslint-disable-next-line no-console -- the one trace of an ask that failed; the notice then stays away, as for a listener never owed it
        console.error('Could not ask whether desktop backgrounds moved', error);
      });
    return () => {
      isLive = false;
    };
  }, []);

  if (!isDue || !isShown) {
    return null;
  }

  const answer = () => {
    setIsDue(false);
    bridge()
      ?.desktopMovedAnswered?.()
      .catch((error: unknown) => {
        // eslint-disable-next-line no-console -- the one trace of a record main could not put aside; the notice is gone for this window either way
        console.error('Could not put the desktop notice away', error);
      });
  };

  return (
    <DockedNotice>
      <CompactFrame
        className="desktop-moved-notice"
        icon={<FluidWallpapersMark className="desktop-moved-notice__mark" />}
        title={t('fluidWallpapers.moved.title')}
        titleId="desktop-moved-notice-title"
        role="dialog"
        aria-modal="false"
        onClose={answer}
        closeLabel={t('app.dismiss')}
        actions={
          <>
            <button
              type="button"
              className="button small subtle"
              onClick={answer}
            >
              {t('fluidWallpapers.moved.notNow')}
            </button>
            <FluidWallpapersButton className="button small" onPress={answer} />
          </>
        }
      >
        <p className="desktop-moved-notice__line">
          {t('fluidWallpapers.moved.line')}
        </p>
      </CompactFrame>
    </DockedNotice>
  );
}
