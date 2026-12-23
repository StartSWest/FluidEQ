/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, type RefObject } from 'react';
import useChatPopover from '../studio/chat/useChatPopover';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { useTitlebarToolsShed } from '../utils/useTitlebarRoom';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { playableInShow } from './showPlayer';
import { useThemeShow } from './showStore';
import ThemeShowPanel from './ThemeShowPanel';
import { useShowLine } from './useShowClock';
import '../styles/FluidWallpapersPointers.scss';

/**
 * The show in the title bar's capsule: one key with its arrow in it, which
 * opens the show's panel. Play and pause are the panel's (Ivan, 2026-12-23:
 * "make the show button integrated, and on click, instead of play and pause,
 * it needs to open the dropdown"). Its mark is a window with another behind
 * it, so it is not taken for the music's Play; lit, with a line under it that
 * says how far the wait has gone, while the show runs.
 *
 * Always there (Ivan, 2026-12-22: "the show button has to be out always, so
 * that people know it is a feature"). Where the bar has no room for it beside
 * the camera, it stands on the camera's place (`useTitlebarRoom`). Only a bar
 * too narrow for Help as well lets go of it: the panel is then the menu's.
 */
export default function ThemeShowKey() {
  const { t } = useTranslation();
  const { items, playing } = useThemeShow();
  useLookStore();
  const panel = useChatPopover();
  // The key it hangs from is gone with Help, in a bar made that narrow.
  const isKeyGone = useTitlebarToolsShed();
  const line = useRef<HTMLSpanElement>(null);
  const hasShow = playableInShow(items).length > 1;
  return (
    <span className={`theme-show${playing ? ' is-playing' : ''}`}>
      <button
        ref={panel.setAnchor}
        type="button"
        className="theme-show__key"
        aria-haspopup="dialog"
        aria-expanded={panel.isOpen}
        aria-label={t('themeShow.title')}
        title={t('themeShow.title')}
        onClick={panel.toggle}
      >
        <span className="theme-show__mark">
          {/* The two windows reach from 2 to 16: the box is moved up by one,
              so what is drawn is in its middle. */}
          <svg viewBox="0 -1 20 20" aria-hidden="true">
            <path d="M6 4.2V3.4A1.4 1.4 0 0 1 7.4 2h9.2A1.4 1.4 0 0 1 18 3.4v6.8a1.4 1.4 0 0 1-1.4 1.4h-.8" />
            <rect x="2" y="6" width="12" height="10" rx="1.6" />
            <path className="is-solid" d="M6.6 8.4v5.2l4-2.6z" />
          </svg>
          {hasShow && <ShowLine line={line} />}
        </span>
        <svg
          className="theme-show__arrow"
          viewBox="0 0 10 10"
          aria-hidden="true"
        >
          <path d="M2.5 4l2.5 2.5L7.5 4" />
        </svg>
      </button>
      <AnchoredMenu
        anchor={panel.anchor}
        isOpen={panel.isOpen && !isKeyGone}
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
