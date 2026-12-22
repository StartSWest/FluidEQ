/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, type RefObject } from 'react';
import useChatPopover from '../studio/chat/useChatPopover';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { useTitlebarCameraShed } from '../utils/useTitlebarRoom';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { pauseShow, playShow, playableInShow } from './showPlayer';
import { useThemeShow } from './showStore';
import ThemeShowPanel from './ThemeShowPanel';
import { useShowLine } from './useShowClock';
import '../styles/FluidWallpapersPointers.scss';

/**
 * The show in the title bar's capsule: Play, with a line that says how far
 * the wait has gone, and the panel beside it. Its mark is a window with
 * another behind it, so it is not taken for the music's Play.
 *
 * Only while the show has two themes to go between (Ivan's header is full in
 * several languages at 1920): nobody who does not use it sees the bar change.
 * Where the bar has no room for all of it, it stands on the camera's place
 * and lends it nothing (`useTitlebarRoom`): the panel is then the menu's.
 */
export default function ThemeShowKey() {
  const { t } = useTranslation();
  const { items, playing } = useThemeShow();
  useLookStore();
  const panel = useChatPopover();
  // The arrow it hangs from is gone with the camera, in a bar made narrower.
  const isArrowGone = useTitlebarCameraShed();
  const line = useRef<HTMLSpanElement>(null);
  const isReady = playableInShow(items).length > 1;
  if (!isReady) {
    return null;
  }
  const name = t(playing ? 'themeShow.pause' : 'themeShow.play');
  return (
    <span className={`theme-show${playing ? ' is-playing' : ''}`}>
      <button
        type="button"
        className="theme-show__play"
        aria-label={name}
        title={name}
        onClick={playing ? pauseShow : playShow}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path d="M6 4.2V3.4A1.4 1.4 0 0 1 7.4 2h9.2A1.4 1.4 0 0 1 18 3.4v6.8a1.4 1.4 0 0 1-1.4 1.4h-.8" />
          <rect x="2" y="6" width="12" height="10" rx="1.6" />
          <path
            className="is-solid"
            d={
              playing
                ? 'M6 8.7h1.5v4.6H6zM8.6 8.7h1.5v4.6H8.6z'
                : 'M6.6 8.4v5.2l4-2.6z'
            }
          />
        </svg>
        <ShowLine line={line} />
      </button>
      <button
        ref={panel.setAnchor}
        type="button"
        className="theme-show__more"
        aria-haspopup="dialog"
        aria-expanded={panel.isOpen}
        aria-label={t('themeShow.title')}
        title={t('themeShow.title')}
        onClick={panel.toggle}
      >
        <svg viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2.5 4l2.5 2.5L7.5 4" />
        </svg>
      </button>
      <AnchoredMenu
        anchor={panel.anchor}
        isOpen={panel.isOpen && !isArrowGone}
        role="dialog"
        className="theme-show-menu"
        ariaLabel={t('themeShow.title')}
        align="right"
      >
        <ThemeShowPanel />
      </AnchoredMenu>
    </span>
  );
}

/** Its own component, so the line is found on the page as it is drawn. */
function ShowLine({ line }: { line: RefObject<HTMLSpanElement | null> }) {
  useShowLine(line);
  return (
    <span className="theme-show__line" aria-hidden="true">
      <span ref={line} />
    </span>
  );
}
