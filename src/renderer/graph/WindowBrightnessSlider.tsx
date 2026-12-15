/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useId, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import {
  PERCENT_SNAPS,
  snapFraction,
  snapPercent,
} from '../utils/percentSnaps';
import { setThemeShade, useThemeShade } from '../utils/theme';
import { THEME_SHADE_MAX, THEME_SHADE_MIN } from '../utils/themeShade';
import useLiveSlider from '../utils/useLiveSlider';
import rangeFill from '../utils/rangeFill';

// Painted frames between two of the window's restyles while Brightness is
// dragged (useLiveSlider): each one restyles the whole window, and one a
// frame apart left the thumb stepping behind the hand (Ivan, 2026-11-18:
// "when doing the Brightness slider, also like that, so it moves smoother").
const BRIGHTNESS_REST_FRAMES = 3;

/**
 * How light the window stands, beside Transparency at the head of the
 * window-colours menu and in the actions menu's tray — the two things either
 * menu sets about the window's look (Ivan, 2026-09-25: "in total I want only
 * two options brightness and transparency"; 2026-09-26: "do same in the main
 * menu … no theme").
 *
 * It is the theme's own slider (`themeShade.ts`), the one the Compact
 * player's menu shows as Dark to Light: with the theme it walks Black to a
 * lighter Ocean,
 * and while a visualizer lends the window its colours it walks those from
 * their darkest, never black, to their lightest ("if ambient is on is not
 * black is ambient color … dark to more lighter").
 *
 * Drawn exactly as Transparency under it, the menu's own slider row: a first
 * cut painted its track in the colours it walks, thickened to carry them, and
 * the two rows read as two different kinds of control (Ivan: "I dont like
 * that bring slider").
 *
 * `reset` stands after the name: the way back to a worn theme's own
 * Brightness in the main menu (`ThemeColourReset`).
 */

const WindowBrightnessSlider = ({ reset }: { reset?: ReactNode }) => {
  const { t } = useTranslation();
  // The thumb under the pointer, the window's restyle a frame behind it
  // (`useLiveSlider`).
  const { shown: shade, set } = useLiveSlider(
    useThemeShade(),
    setThemeShade,
    BRIGHTNESS_REST_FRAMES,
  );
  const id = useId();
  return (
    <label
      className="graph-view-menu__slider"
      htmlFor={id}
      title={t('graph.sceneTint.brightnessHint')}
    >
      <svg className="graph-view-menu__icon" viewBox="0 0 16 16" aria-hidden>
        <circle cx="8" cy="8" r="3" />
        <path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3" />
      </svg>
      <span>
        {t('graph.sceneTint.brightness')}
        {reset}
      </span>
      {/* The quarters, marked and fallen into (`percentSnaps.ts`; Ivan,
          2026-09-26: "25 50 75 for both"). 75 is Ocean as it shipped. */}
      <span className="graph-view-menu__track">
        {PERCENT_SNAPS.map((snap) => (
          <i
            key={snap}
            className="graph-view-menu__snap"
            style={
              {
                '--snap-frac': snapFraction(
                  snap,
                  THEME_SHADE_MIN,
                  THEME_SHADE_MAX,
                ),
              } as CSSProperties
            }
            aria-hidden
          />
        ))}
        <input
          id={id}
          type="range"
          aria-label={t('graph.sceneTint.brightness')}
          min={THEME_SHADE_MIN}
          max={THEME_SHADE_MAX}
          step={1}
          value={shade}
          style={rangeFill(shade, THEME_SHADE_MIN, THEME_SHADE_MAX)}
          onChange={(event) => set(snapPercent(Number(event.target.value)))}
        />
      </span>
      <span className="graph-view-menu__value" aria-hidden>
        {t('graph.scene.percent', { percent: String(shade) })}
      </span>
    </label>
  );
};

export default WindowBrightnessSlider;
