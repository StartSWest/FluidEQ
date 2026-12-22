/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useId, useRef, useState } from 'react';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import MenuPreferenceIcon from '../components/MenuPreferenceIcon';
import SignalBrandMark from '../components/SignalBrandMark';
import DaylightSourceChoice from '../graph/DaylightSourceChoice';
import LookColourSlider from '../graph/LookColourSlider';
import AppIconTintSwitch from '../graph/AppIconTintSwitch';
import SceneDaylightSlider from '../graph/SceneDaylightSlider';
import WindowBrightnessSlider from '../graph/WindowBrightnessSlider';
import { useTranslation } from '../utils/I18nContext';
import useIsSceneLook from '../utils/useIsSceneLook';
import { ownedLookPack } from '../store/lookStoreState';
import {
  playerPiecesOf,
  setPlayerPieces,
  usePlayerPiecesWorn,
} from '../store/playerPieces';
import { useWornLooks } from '../store/wornLooks';
import ThemeShowRow from '../themeShow/ThemeShowRow';
import AnchoredMenu from '../widgets/AnchoredMenu';
import Switch from '../widgets/Switch';
import PlayerBlurSlider from './PlayerBlurSlider';
import PlayerIcon from './PlayerIcon';
import { setPlayerPetShown, usePlayerPetShown } from './playerPet';
import useMenuDismiss from './useMenuDismiss';
import { isFeature } from '../../common/features';
import { useFeaturesOff } from '../utils/features';
import {
  setWindowMode,
  setWindowPinned,
  useWindowMode,
} from './windowModeStore';

/**
 * The full app's pages the amp can go back to: the seven its menu offers,
 * and the headphone corrections, which the Curves menu under its faders
 * opens (that page is the full app's; the amp has no room for it).
 */
export type TPlayerPage =
  'video' | 'share' | 'eq' | 'dsp' | 'library' | 'karaoke' | 'plus' | 'presets';

// In the tab strip's order, under its names and behind its glyphs, all read
// from the same keys and the same icon set — this menu stands in for that
// strip while the window is the player, and a page a listener recognises by
// its picture up there should be the same picture here (Ivan, 2026-09-22).
const PAGES = [
  { page: 'video', labelKey: 'tabs.media', icon: 'video' },
  { page: 'share', labelKey: 'tabs.share', icon: 'waveform' },
  { page: 'eq', labelKey: 'tabs.eq', icon: 'layout' },
  { page: 'dsp', labelKey: 'tabs.dsp', icon: 'configure' },
  { page: 'library', labelKey: 'tabs.library', icon: 'album' },
  { page: 'karaoke', labelKey: 'tabs.karaoke', icon: 'microphone' },
  { page: 'plus', labelKey: 'tabs.plusTab', icon: 'plusPass' },
] as const satisfies readonly {
  page: TPlayerPage;
  labelKey: string;
  icon: MenuIconName;
}[];

/**
 * Always on top, as a row of the settings tray: a switch, because it is one
 * yes-or-no about the amp's window, like Animations in the app's own tray.
 */
const PinPreference = () => {
  const { t } = useTranslation();
  const { isPinned } = useWindowMode();
  const id = useId();
  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="pin" />
      <label htmlFor={id} className="menu-preference__label">
        {t('player.menu.alwaysOnTop')}
      </label>
      <span className="menu-preference__switch">
        <Switch
          id={id}
          isOn={isPinned}
          isDisabled={false}
          handleToggle={() => setWindowPinned(!isPinned).catch(() => undefined)}
          ariaLabel={t('player.menu.alwaysOnTop')}
        />
      </span>
    </div>
  );
};

/**
 * The pet on the amp's picture, shown or hidden (Ivan, 2026-11-27: "add
 * option to show and hide pet in the menu of the amp"): a switch, a
 * yes-or-no about what the amp shows, under Always on top.
 */
const PetPreference = () => {
  const { t } = useTranslation();
  const isShown = usePlayerPetShown();
  const id = useId();
  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="pet" />
      <label htmlFor={id} className="menu-preference__label">
        {t('player.menu.showPet')}
      </label>
      <span className="menu-preference__switch">
        <Switch
          id={id}
          isOn={isShown}
          isDisabled={false}
          handleToggle={() => setPlayerPetShown(!isShown)}
          ariaLabel={t('player.menu.showPet')}
        />
      </span>
    </div>
  );
};

/**
 * What the worn theme stands on the player and under it, on or off: there only
 * with a theme that brings something, under the other things the player shows.
 */
const PiecesPreference = () => {
  const { t } = useTranslation();
  const isWorn = usePlayerPiecesWorn();
  const { theme } = useWornLooks();
  const id = useId();
  if (!playerPiecesOf(ownedLookPack(theme))) {
    return null;
  }
  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="pieces" />
      <label htmlFor={id} className="menu-preference__label">
        {t('player.menu.pieces')}
      </label>
      <span className="menu-preference__switch">
        <Switch
          id={id}
          isOn={isWorn}
          isDisabled={false}
          handleToggle={() => setPlayerPieces(!isWorn)}
          ariaLabel={t('player.menu.pieces')}
        />
      </span>
    </div>
  );
};

interface IPlayerMarkMenuProps {
  onFold: () => void;
  /** Back to the full app, on one of its pages. */
  onOpenPage: (page: TPlayerPage) => void;
}

interface IPlayerMarkMenuItemsProps extends IPlayerMarkMenuProps {
  /** Every choice closes the menu before it acts. */
  onClose: () => void;
}

/**
 * What the mark's menu holds, apart from the menu that holds it, so Help can
 * draw the menu as it is without opening one (`help/live/playerFigures`).
 */
export const PlayerMarkMenuItems = ({
  onFold,
  onOpenPage,
  onClose,
}: IPlayerMarkMenuItemsProps) => {
  const { t } = useTranslation();
  const isSceneLook = useIsSceneLook();
  // The pages of parts switched off in the main menu are not offered, as
  // they are not on the title bar (`common/features.ts`).
  const featuresOff = useFeaturesOff();
  const pages = PAGES.filter(
    ({ page }) => !isFeature(page) || !featuresOff.includes(page),
  );
  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  return (
    <>
      {/* The way back to the full app, first and largest: it is the one
          thing everybody opens this menu for. */}
      <button
        type="button"
        role="menuitem"
        className="player-menu__home"
        onClick={run(() => {
          setWindowMode('app').catch(() => undefined);
        })}
      >
        <PlayerIcon name="app" />
        <span className="player-menu__home-text">
          <b>{t('player.menu.fullApp')}</b>
          <small>{t('player.menu.fullAppHint')}</small>
        </span>
        <PlayerIcon name="chevronRight" />
      </button>
      {/* The app's pages, each behind the glyph the tab strip gives it, four
          to a row: this menu stands in for that strip. */}
      <div
        className="player-menu__pages"
        role="group"
        aria-label={t('player.menu.openIn')}
      >
        {pages.map(({ page, labelKey, icon }) => (
          <button
            key={page}
            type="button"
            role="menuitem"
            className="player-menu__page"
            onClick={run(() => onOpenPage(page))}
          >
            <span className="player-menu__page-icon" aria-hidden="true">
              <MenuIcon name={icon} />
            </span>
            {t(labelKey)}
          </button>
        ))}
      </div>
      <div className="actions-menu__prefs">
        <div className="actions-menu__sliders">
          <WindowBrightnessSlider />
          <LookColourSlider />
          {/* A Plus visualizer's own time of day and what it follows, as in
              the full app's window-colours menu (Ivan, 2026-10-25: "we also
              need a separate scene brightness slider for plus viz", "and the
              follow day and all that same as in the full app"). */}
          {isSceneLook && (
            <>
              <PlayerBlurSlider />
              <SceneDaylightSlider />
              <DaylightSourceChoice />
            </>
          )}
          <AppIconTintSwitch />
        </div>
        {/* How the amp looks above, how its window behaves below. */}
        <div className="actions-menu__prefs-rule" aria-hidden="true" />
        {/* The title bar's show key is the full app's: here it is a row. */}
        <ThemeShowRow />
        <PinPreference />
        <PetPreference />
        <PiecesPreference />
      </div>
      <hr className="player-menu__rule" />
      <button
        type="button"
        role="menuitem"
        className="player-menu__fold"
        onClick={run(onFold)}
      >
        <PlayerIcon name="fold" />
        <span>{t('player.menu.fold')}</span>
      </button>
    </>
  );
};

/**
 * The FluidEQ mark on its key, and the menu it opens.
 *
 * On the Stage's glass (Ivan, 2026-09-27), in the order it is used: the way
 * back to the full app, large; the app's seven pages behind the tab strip's
 * glyphs; the app's own settings tray — Brightness, Transparency or Tint
 * (the sliders' handles and the dials are Look's, in the full app), the same
 * components
 * writing the same settings (Ivan, 2026-09-26: "add brightness and
 * transparency same as in app"), with Always on top under its hairline,
 * where the app keeps how it behaves; and the fold at the foot.
 *
 * Brightness is the amp's own, as the theme always was (`utils/theme.ts`):
 * the same slider over the same range as the full app's, remembered apart
 * because the two are never on screen at once (Ivan, 2026-09-22).
 *
 * The folded line wears the same key (`FoldStrip`) but not this menu: a
 * window one line tall has nowhere to open one (Ivan, 2026-09-22), so there
 * the key is the way back to the app.
 */
const PlayerMarkMenu = ({ onFold, onOpenPage }: IPlayerMarkMenuProps) => {
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setIsMenuOpen(false), []);
  useMenuDismiss(isMenuOpen, holder, closeMenu);

  return (
    <div className="player-title__menu" ref={holder}>
      <button
        type="button"
        className="player-title__mark"
        aria-label={t('player.menu')}
        title={t('player.menu')}
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
      >
        <SignalBrandMark />
        <PlayerIcon name="caret" className="player-icon player-icon--caret" />
      </button>
      <AnchoredMenu
        anchor={holder.current}
        isOpen={isMenuOpen}
        align="left"
        className="player-menu player-menu--mark"
        ariaLabel={t('player.menu')}
      >
        <PlayerMarkMenuItems
          onFold={onFold}
          onOpenPage={onOpenPage}
          onClose={closeMenu}
        />
      </AnchoredMenu>
    </div>
  );
};

export default PlayerMarkMenu;
