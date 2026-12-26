/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId } from 'react';
import { ownedLookPack } from '../store/lookStoreState';
import { useWornLooks } from '../store/wornLooks';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';
import { setThemeHandWorn, useThemeHandWorn } from './wornHand';

/**
 * The worn theme's own numbers, titles and icons, or FluidEQ's with the theme
 * still on: a letter is what somebody reads with, and one that suits a theme
 * need not suit their eyes. There only with a theme that brings a hand.
 */
const ThemeHandSwitch = () => {
  const { t } = useTranslation();
  const id = useId();
  const isOn = useThemeHandWorn();
  const { theme } = useWornLooks();
  if (!ownedLookPack(theme)?.theme?.hand) {
    return null;
  }
  const name = t('graph.sceneTint.hand');
  return (
    <div
      className="graph-view-menu__slider graph-view-menu__slider--switch"
      title={t('graph.sceneTint.handHint')}
    >
      <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
        <path d="M2.5 12.5 6.3 3.5l3.8 9" />
        <path d="M3.9 9.4h4.8" />
        <path d="M11.6 6.2c1.9-1 2.4.2 1.4 1.5l-1.8 2.4h2.8" />
      </svg>
      <label htmlFor={id}>{name}</label>
      <span className="graph-view-menu__switch">
        <Switch
          id={id}
          isOn={isOn}
          isDisabled={false}
          handleToggle={() => setThemeHandWorn(!isOn)}
          ariaLabel={name}
        />
      </span>
    </div>
  );
};

export default ThemeHandSwitch;
