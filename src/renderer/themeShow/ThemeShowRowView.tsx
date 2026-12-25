/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { LiHTMLAttributes, ReactNode } from 'react';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';

interface IThemeShowRowViewProps {
  picture: ReactNode;
  name: string;
  isNow: boolean;
  /** The account cannot wear it now: the show passes over it. */
  waits: boolean;
  isOver?: boolean;
  /** One place up or down, from the arrow keys on its handle. */
  onMove: (step: 1 | -1) => void;
  onRemove: () => void;
  /** Pressed: this theme now. None where it cannot be worn. */
  onGo?: () => void;
  /** What makes the row one that can be dragged (`ThemeShowList`). */
  drag?: LiHTMLAttributes<HTMLLIElement>;
}

/** One theme of the show, in its panel's list. */
export default function ThemeShowRowView({
  picture,
  name,
  isNow,
  waits,
  isOver = false,
  onMove,
  onRemove,
  onGo,
  drag,
}: IThemeShowRowViewProps) {
  const { t } = useTranslation();
  const states = [
    isNow ? 'is-now' : '',
    waits ? 'is-waiting' : '',
    isOver ? 'is-over' : '',
  ].filter(Boolean);
  return (
    <li
      // eslint-disable-next-line react/jsx-props-no-spreading -- the drag handlers of one group, handed on whole
      {...drag}
      className={['theme-show-row', ...states].join(' ')}
      aria-current={isNow ? 'true' : undefined}
    >
      <button
        type="button"
        className="theme-show-row__grip"
        aria-label={t('themeShow.move', { name })}
        title={t('themeShow.move.hint')}
        onKeyDown={(event) => {
          if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
            // Kept from the menu the panel may stand in, whose arrows walk
            // its rows.
            event.preventDefault();
            event.stopPropagation();
            onMove(event.key === 'ArrowUp' ? -1 : 1);
          }
        }}
      >
        <svg viewBox="0 0 8 14" aria-hidden="true">
          <path d="M2 2h0M6 2h0M2 7h0M6 7h0M2 12h0M6 12h0" />
        </svg>
      </button>
      <button
        type="button"
        className="theme-show-row__go"
        title={waits || isNow ? undefined : t('themeShow.goTo', { name })}
        disabled={waits}
        onClick={onGo}
      >
        <span className="theme-show-row__picture">
          {picture}
          {waits && <MenuIcon name="lock" />}
        </span>
        <span className="theme-show-row__words">
          <b>{name}</b>
          {(waits || isNow) && (
            <small>
              {waits ? t('themeShow.withPlus') : t('themeShow.now')}
            </small>
          )}
        </span>
      </button>
      <button
        type="button"
        className="theme-show-row__off"
        aria-label={t('themeShow.remove', { name })}
        title={t('themeShow.remove', { name })}
        onClick={onRemove}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
        </svg>
      </button>
    </li>
  );
}
