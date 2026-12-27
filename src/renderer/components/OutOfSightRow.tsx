/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import { useTranslation } from '../utils/I18nContext';
import MenuPreferenceIcon from './MenuPreferenceIcon';
import '../styles/OutOfSight.scss';

/**
 * "Out of sight" in the main menu's settings, beside Start with Windows: one
 * row that opens its panel (`OutOfSightDialog.tsx`). A row like its
 * neighbours, glyph, name, control, with an arrow where they have a switch:
 * what it holds is three answers for each of two players, which no switch
 * says.
 *
 * The panel is the menu's to open and to hold (`ActionsMenu.tsx`), as its
 * other dialogs are: the menu closes as the panel opens, and a panel kept
 * here would have closed with it.
 */
const OutOfSightRow = ({ onOpen }: { onOpen: () => void }) => {
  const { t } = useTranslation();
  const nameId = useId();

  return (
    <div className="menu-preference">
      <MenuPreferenceIcon name="away" />
      <span id={nameId} className="menu-preference__label">
        {t('outOfSight.menu')}
      </span>
      <span className="menu-preference__switch">
        <button
          type="button"
          className="button small subtle menu-preference__open"
          aria-labelledby={nameId}
          aria-haspopup="dialog"
          onClick={onOpen}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M6 3.5 10.5 8 6 12.5" />
          </svg>
        </button>
      </span>
    </div>
  );
};

export default OutOfSightRow;
