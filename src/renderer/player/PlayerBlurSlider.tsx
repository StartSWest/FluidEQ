/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useId } from 'react';
import { BACKDROP_VEIL_OFF, useBackdropVeil } from '../utils/backdropVeil';
import { useTranslation } from '../utils/I18nContext';
import rangeFill from '../utils/rangeFill';
import useLiveSlider from '../utils/useLiveSlider';
import { PLAYER_BLUR_MAX, setPlayerBlur, usePlayerBlur } from './playerBlur';

/**
 * Blur, under Transparency in the amp's menu: how soft the scene is behind
 * the panes. At Transparency 0 there is nothing of it behind them, and the
 * row rests.
 */
export default function PlayerBlurSlider() {
  const { t } = useTranslation();
  const id = useId();
  const isLive = useBackdropVeil() < BACKDROP_VEIL_OFF;
  // The thumb under the pointer, the window's restyle a frame behind it.
  const { shown, set } = useLiveSlider(usePlayerBlur(), setPlayerBlur);
  return (
    <label
      className={`graph-view-menu__slider${isLive ? '' : ' is-disabled'}`}
      htmlFor={id}
      title={t('graph.blurHint')}
    >
      <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
        <path d="M8 2.5C5.5 5.4 4 7.3 4 9a4 4 0 008 0c0-1.7-1.5-3.6-4-6.5z" />
      </svg>
      <span>{t('graph.blur')}</span>
      <span className="graph-view-menu__track">
        <input
          id={id}
          type="range"
          aria-label={t('graph.blur')}
          min={0}
          max={PLAYER_BLUR_MAX}
          step={1}
          disabled={!isLive}
          value={shown}
          style={rangeFill(shown, 0, PLAYER_BLUR_MAX)}
          onChange={(event) => set(Number(event.target.value))}
        />
      </span>
      <span className="graph-view-menu__value" aria-hidden>
        {t('graph.scene.percent', {
          percent: String(Math.round((shown / PLAYER_BLUR_MAX) * 100)),
        })}
      </span>
    </label>
  );
}
