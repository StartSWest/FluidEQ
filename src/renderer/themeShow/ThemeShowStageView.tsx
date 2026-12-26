/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode, RefObject } from 'react';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';

export interface IThemeShowStageViewProps {
  picture: ReactNode;
  name: string;
  /** What comes next, or why the show stands. */
  under: string;
  /** What is left of the wait; none while the show stands. */
  left: string | undefined;
  isPlaying: boolean;
  line: RefObject<HTMLSpanElement | null>;
  onStep: (direction: 1 | -1) => void;
  onPlay: () => void;
}

/**
 * The theme on now, large, with what comes next and the three keys: as the
 * show's panel draws it from the window's own show, and What's New and Help
 * from a show of their own.
 */
export default function ThemeShowStageView({
  picture,
  name,
  under,
  left,
  isPlaying,
  line,
  onStep,
  onPlay,
}: IThemeShowStageViewProps) {
  const { t } = useTranslation();
  const play = t(isPlaying ? 'themeShow.pause' : 'themeShow.play');
  return (
    <div className="theme-show-stage">
      {picture}
      <div className="theme-show-stage__words">
        <b>{name}</b>
        <span>
          <span className="theme-show-stage__next">{under}</span>
          {left !== undefined && (
            <span className="theme-show-stage__left">{left}</span>
          )}
        </span>
      </div>
      <div className="theme-show-stage__keys">
        <button
          type="button"
          aria-label={t('themeShow.previous')}
          title={t('themeShow.previous')}
          onClick={() => onStep(-1)}
        >
          <MenuIcon name="previous" />
        </button>
        <button
          type="button"
          className="is-main"
          aria-label={play}
          title={play}
          onClick={onPlay}
        >
          <MenuIcon name={isPlaying ? 'pause' : 'play'} />
        </button>
        <button
          type="button"
          aria-label={t('themeShow.next')}
          title={t('themeShow.next')}
          onClick={() => onStep(1)}
        >
          <MenuIcon name="next" />
        </button>
      </div>
      <span className="theme-show-stage__line" aria-hidden="true">
        <span ref={line} />
      </span>
    </div>
  );
}
