/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import MenuIcon from '../icons/MenuIcon';
import useChatPopover from '../studio/chat/useChatPopover';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import AnchoredMenu from '../widgets/AnchoredMenu';
import { pauseShow, playShow, playableInShow } from './showPlayer';
import { useThemeShow } from './showStore';
import ThemeShowPanel from './ThemeShowPanel';
import { showTimeText } from './themeShowWords';
import '../styles/FluidWallpapersPointers.scss';

/**
 * The show as a row of the actions menu, under the window's theme, and of the
 * compact player's own menu: always there, so it is where a show begins and
 * where the title bar's key goes when it has no room.
 */
export default function ThemeShowRow() {
  const { t, locale } = useTranslation();
  const show = useThemeShow();
  useLookStore();
  const panel = useChatPopover();
  const isReady = playableInShow(show.items).length > 1;
  const name = t(show.playing ? 'themeShow.pause' : 'themeShow.play');
  return (
    <div className="menu-preference theme-show-entry">
      <MenuIcon name="playlist" className="menu-preference__icon" />
      <span className="menu-preference__label">{t('themeShow.title')}</span>
      <span className="theme-show-entry__end">
        <button
          ref={panel.setAnchor}
          type="button"
          role="menuitem"
          className="theme-show-entry__open"
          aria-haspopup="dialog"
          aria-expanded={panel.isOpen}
          onClick={panel.toggle}
        >
          {isReady
            ? t('themeShow.sum', {
                count: show.items.length,
                time: showTimeText(locale, show),
              })
            : t('themeShow.choose')}
        </button>
        {isReady && (
          <button
            type="button"
            role="menuitem"
            className="theme-show-entry__play"
            aria-label={name}
            title={name}
            onClick={show.playing ? pauseShow : playShow}
          >
            <MenuIcon name={show.playing ? 'pause' : 'play'} />
          </button>
        )}
      </span>
      <AnchoredMenu
        anchor={panel.anchor}
        isOpen={panel.isOpen}
        role="dialog"
        className="theme-show-menu"
        ariaLabel={t('themeShow.title')}
        align="right"
      >
        <ThemeShowPanel />
      </AnchoredMenu>
    </div>
  );
}
