/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import PlayerIcon from './PlayerIcon';
import type { IBandPages } from './useBandPages';

/** The window the bands' row runs behind, with the arrow to each next page. */
const BandsWindow = ({
  pages: { canBack, canOn, turnPage },
  children,
}: {
  pages: IBandPages;
  /** The row itself, which scrolls. */
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div
      className={`player-bands__window${canBack ? ' can-back' : ''}${
        canOn ? ' can-on' : ''
      }`}
    >
      {children}
      {canBack && (
        <button
          type="button"
          className="player-bands__page is-back"
          aria-label={t('player.eq.pageBack')}
          title={t('player.eq.pageBack')}
          onClick={() => turnPage(-1)}
        >
          <PlayerIcon name="chevronLeft" />
        </button>
      )}
      {canOn && (
        <button
          type="button"
          className="player-bands__page is-on"
          aria-label={t('player.eq.pageOn')}
          title={t('player.eq.pageOn')}
          onClick={() => turnPage(1)}
        >
          <PlayerIcon name="chevronRight" />
        </button>
      )}
    </div>
  );
};

export default BandsWindow;
