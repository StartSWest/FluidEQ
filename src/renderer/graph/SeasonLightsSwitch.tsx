/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import { DEFAULT_THEME } from '../store/defaultThemeKeys';
import {
  isLightsSeason,
  setSeasonLights,
  useSeasonLights,
} from '../store/seasonLights';
import { useWornLooks } from '../store/wornLooks';
import { useTranslation } from '../utils/I18nContext';
import Switch from '../widgets/Switch';

/**
 * What the default theme hangs at Christmas, the lights and the pet's hat, on
 * or off (`seasonLights.ts`), under the window's Brightness and Tint. There only
 * while there is something to switch: the season, with that theme worn.
 */
const SeasonLightsSwitch = () => {
  const { t } = useTranslation();
  const id = useId();
  const isOn = useSeasonLights();
  const { theme } = useWornLooks();
  if (theme !== DEFAULT_THEME || !isLightsSeason(new Date())) {
    return null;
  }
  const name = t('graph.sceneTint.seasonLights');
  return (
    <div
      className="graph-view-menu__slider graph-view-menu__slider--switch"
      title={t('graph.sceneTint.seasonLightsHint')}
    >
      <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
        <path d="M1.5 3.2c3.2 2.6 9.8 2.6 13 0" />
        <path d="M4 5v1.4M8 5.4v1.4M12 5v1.4" />
        <path d="M4 6.4c1.5 1.7 1.2 3.4 0 4.6-1.2-1.2-1.5-2.9 0-4.6zM8 6.8c1.5 1.7 1.2 3.4 0 4.6-1.2-1.2-1.5-2.9 0-4.6zM12 6.4c1.5 1.7 1.2 3.4 0 4.6-1.2-1.2-1.5-2.9 0-4.6z" />
      </svg>
      <label htmlFor={id}>{name}</label>
      <span className="graph-view-menu__switch">
        <Switch
          id={id}
          isOn={isOn}
          isDisabled={false}
          handleToggle={() => setSeasonLights(!isOn)}
          ariaLabel={name}
        />
      </span>
    </div>
  );
};

export default SeasonLightsSwitch;
