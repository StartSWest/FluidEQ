/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import Glyph from '../../../../community/Glyph';
import { useTranslation } from '../../../../utils/I18nContext';
import '../../../../styles/SoundPins.scss';
import '../../../../styles/StudioChat.scss';
import '../../../../styles/SoundCard.scss';
import '../../../../styles/SoundChat.scss';
import '../../../../styles/SmartEq.scss';

/** The pane's width beside a page, between its own two measures. */
export const TOUR_PANE = 430;

/** One of the keys in the pane's head, as `SoundChat` draws them. */
export const TourPaneKey = ({
  glyph,
}: {
  glyph: 'history' | 'plus' | 'more' | 'close';
}) => (
  <button type="button" className="studio-chat__icon">
    <Glyph name={glyph} />
  </button>
);

/**
 * The pane Tune with AI and Smart EQ share, beside the DSP page or the
 * Library, down to the foot of the column (`SoundChatColumn`): its two sides
 * over it, the one shown lit.
 */
export default function TourPane({
  side,
  top,
  bottom = 0,
  children,
}: {
  side: 'smart' | 'ai';
  /** Where it starts down the column: under the DSP page's bar, or at 0. */
  top: number;
  /** What stands under it: the transport, where a song plays. */
  bottom?: number;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <aside
      className="sound-chat-column"
      style={{ width: TOUR_PANE, top, bottom }}
    >
      <div className="sound-chat__sides">
        <div className="segmented">
          {(['smart', 'ai'] as const).map((one) => (
            <button
              key={one}
              type="button"
              className={`segmented__option${one === side ? ' is-selected' : ''}`}
            >
              {t(one === 'smart' ? 'smartPreset.title' : 'soundChat.title')}
            </button>
          ))}
        </div>
      </div>
      {children}
    </aside>
  );
}
