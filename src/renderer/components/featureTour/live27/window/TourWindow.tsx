/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import { RailColumn } from '../../../../help/live/railFigures';
import { WindowTitlebar } from '../../../../help/live/windowFigures';
import { useTranslation } from '../../../../utils/I18nContext';
import type { TTitlebarPlace } from '../../../../utils/titlebarPlaces';

/** FluidEQ's window as a walk lays it out, in its own pixels. */
export const TOUR_WINDOW = {
  width: 1600,
  height: 900,
  /** The titlebar's strip. */
  bar: 66,
  /** The left rail, with the engine's key and the output's meter. */
  rail: 132,
  /** The floor at the column's foot. */
  edge: 14,
  /** The panel at the right, folded to its button, and open. */
  fold: 36,
  side: 330,
} as const;

/** The centre column's own room, the right panel folded. */
export const TOUR_COLUMN = {
  width: TOUR_WINDOW.width - TOUR_WINDOW.rail - TOUR_WINDOW.fold,
  height: TOUR_WINDOW.height - TOUR_WINDOW.bar - TOUR_WINDOW.edge,
} as const;

interface ITourWindowProps {
  /** The page's own tab, lit in the title bar. */
  place: 'eq' | TTitlebarPlace;
  /** The preset playing, by name, over the title bar's meter. */
  preset?: string;
  /** The transport at the window's foot, where a song plays. */
  transport?: ReactNode;
  /** The right panel's cards, where a walk has it open. */
  side?: ReactNode;
  /** What hangs over the window: a menu, a list. */
  over?: ReactNode;
  /** The page, in the centre column. */
  children: ReactNode;
}

/** The panel at the window's right, as `SoundPanel` draws it: its button,
 * and its cards while it is open. */
const SidePanel = ({
  width,
  children,
}: {
  width: number;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className={`right-content${children ? ' is-shown' : ''}`}
      style={{ width, height: TOUR_COLUMN.height }}
    >
      <div className="right-content__panel" style={{ width }}>
        <div className="right-content__head">
          <button
            type="button"
            className="right-content__fold"
            aria-expanded={Boolean(children)}
            aria-label={t('app.soundPanel')}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="2" y="2.5" width="12" height="11" rx="1.6" />
              <path d="M10 2.5v11" />
              <path
                className="right-content__fold-arrow"
                d="M7.4 6.2 5.6 8l1.8 1.8"
              />
            </svg>
          </button>
        </div>
        <div className="right-content__scroll">{children}</div>
      </div>
    </div>
  );
};

/**
 * FluidEQ's window for a walk: its title bar, the left rail, the centre
 * column with its page, and the transport. The bar and the rail are Help's
 * drawings of them, made of their own parts and moving with made-up music;
 * nothing here reads the listener's.
 */
export default function TourWindow({
  place,
  preset,
  transport,
  side,
  over,
  children,
}: ITourWindowProps) {
  const sideWidth = side ? TOUR_WINDOW.side : TOUR_WINDOW.fold;
  return (
    <div
      className="tour-window"
      style={{ width: TOUR_WINDOW.width, height: TOUR_WINDOW.height }}
    >
      <div className="tour-window__bar" style={{ height: TOUR_WINDOW.bar }}>
        <WindowTitlebar place={place} preset={preset} />
      </div>
      <div className="tour-window__body">
        <div className="tour-window__rail">
          <RailColumn height={TOUR_WINDOW.height - TOUR_WINDOW.bar} />
        </div>
        <div
          className={`tour-window__column${transport ? ' has-transport' : ''}`}
          style={{
            width: TOUR_WINDOW.width - TOUR_WINDOW.rail - sideWidth,
            height: TOUR_COLUMN.height,
          }}
        >
          {children}
        </div>
        <SidePanel width={sideWidth}>{side}</SidePanel>
      </div>
      {transport}
      {over}
    </div>
  );
}
