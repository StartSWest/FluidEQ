/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, type ReactNode } from 'react';
import SignalBrandMark from '../../components/SignalBrandMark';
import KeyArrow from '../../icons/KeyArrow';
import Chevron from '../../icons/Chevron';
import MenuIcon from '../../icons/MenuIcon';
import VoicingIcon from '../../icons/VoicingIcon';
import PetCanvas, { TITLEBAR_PET_ART } from '../../pet/PetCanvas';
import WindowModeSwitch from '../../player/WindowModeSwitch';
import {
  WorkspaceTabsLeft,
  WorkspaceTabsRight,
} from '../../shell/WorkspaceTabStrips';
import type { TTitlebarPlace } from '../../utils/titlebarPlaces';
import { useTranslation } from '../../utils/I18nContext';
import WaveformVisualizer from '../../WaveformVisualizer';
import WordmarkStill from '../../shell/wordmark/WordmarkStill';
import HelpMusic from './HelpMusic';
import runsOnMac from '../../utils/platform';

/**
 * The window chapter's title bar, drawn by the bar's own parts
 * (`helpChapters/start.ts` frames its two ends out of it).
 *
 * The identity, both tab strips, the creature's art and the window-mode
 * switch are the bar's own components, with the EQ tab lit; the buttons
 * whose components open menus, read the engine or listen to the music — the
 * actions and Help triggers, the creature's button, Windows' three — are
 * their markup, class for class, as `AppTitlebar` draws them. The signal is the
 * meter itself, moving with made-up music (`HelpMusic`), which opens no
 * capture of the reader's output, and without the preset plate over it,
 * which would read the reader's own preset.
 *
 * The bar's window-width rules apply as they do in the window, so the
 * drawing shows the bar the reader has: names on the tabs on a wide window,
 * glyphs on a narrower one. Only its own box is Help's (`_helpLive.scss`).
 */

const nothing = () => undefined;

/** The actions trigger's glyph, three lines, as `ActionsMenu` draws it. */
const MENU_LINES = 'M4 7h16M4 12h16M4 17h16';

/** The preset playing, on its plate over the meter (`WavePresetMusic`). */
const PresetPlate = ({ name }: { name: string }) => (
  <div className="wave-preset">
    <div className="wave-preset__holder">
      <button type="button" className="wave-preset__plate">
        <VoicingIcon className="wave-preset__glyph" />
        <span className="wave-preset__title">
          <span className="wave-preset__name">{name}</span>
        </span>
        <Chevron className="wave-preset__caret" />
      </button>
    </div>
  </div>
);

/**
 * The whole title bar, with `place`'s tab lit: What's New stands it over the
 * window each of its slides walks.
 */
export const WindowTitlebar = ({
  place,
  preset,
}: {
  place: 'eq' | TTitlebarPlace;
  /** A made-up preset's name, on the plate over the meter; none is drawn. */
  preset?: string;
}) => {
  const { t } = useTranslation();
  const plate = useCallback(
    (): ReactNode => preset !== undefined && <PresetPlate name={preset} />,
    [preset],
  );
  return (
    <header className="workspace-header window-titlebar">
      <div className="window-titlebar__left">
        <div className="workspace-header__identity">
          <SignalBrandMark />
          <WordmarkStill />
        </div>
        <WorkspaceTabsLeft
          activeTab={place}
          lastEqTab="eq"
          onSelect={nothing}
          onApproach={nothing}
        />
      </div>
      <div className="titlebar-nav">
        {/* The meter itself, moving with made-up music: never the reader's
            capture, and never the preset plate, which reads their preset. */}
        <HelpMusic>
          <WaveformVisualizer overlay={plate} />
        </HelpMusic>
      </div>
      <div className="window-titlebar__right">
        <WorkspaceTabsRight
          activeTab={place}
          onSelect={nothing}
          onApproach={nothing}
        />
        <button
          type="button"
          className="support-pet"
          aria-label={t('support.pet.title')}
        >
          <PetCanvas art={TITLEBAR_PET_ART} isCelebrating={false} />
        </button>
        <div className="titlebar-instrument">
          <div className="workspace-header__tools actions-menu">
            <button
              type="button"
              className="workspace-header__tools-trigger"
              aria-label={t('app.actions')}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={MENU_LINES} />
              </svg>
              <span className="status-dot" />
              <KeyArrow />
            </button>
          </div>
          <button
            type="button"
            className="workspace-header__tools-trigger capture-key"
            aria-label={t('forum.capture.key')}
          >
            <MenuIcon name="camera" />
          </button>
          <div className="workspace-header__tools help-menu">
            <button
              type="button"
              className="workspace-header__tools-trigger help-menu__trigger"
              aria-label={t('help.menu')}
            >
              <MenuIcon name="guide" />
              <KeyArrow />
            </button>
          </div>
          <WindowModeSwitch />
        </div>
        {/* Windows' three; a Mac draws its own at the other end. */}
        {!runsOnMac() && (
          <div className="window-titlebar__controls">
            <button
              type="button"
              className="window-control"
              aria-label={t('app.window.minimizeApp')}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 6h8" />
              </svg>
            </button>
            <button
              type="button"
              className="window-control"
              aria-label={t('app.window.restoreApp')}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M4 3h6v6M2 5v5h6V4" />
              </svg>
            </button>
            <button
              type="button"
              className="window-control window-control--close"
              aria-label={t('app.window.closeApp')}
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M3 3l6 6M9 3l-6 6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

/** The whole title bar, on the EQ page. */
const WindowHeaderDrawing = () => <WindowTitlebar place="eq" />;

export default WindowHeaderDrawing;
