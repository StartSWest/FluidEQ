/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { memo, useMemo } from 'react';
import type { FilterTypeEnum } from '../../common/constants';
import type { IEqSettings } from '../../common/dsp/chain';
import { gainAtFrequency, getTFCoefficients } from '../../common/response';
import { useTranslation } from '../utils/I18nContext';

/**
 * A draft's Curve drawn whole, as the main equalizer plays it, over the
 * card its assistant was answered with: the shape the member hears, where
 * the card's rows only list the bands. Drawn once per draft; nothing here
 * moves with the music.
 */

const WIDTH = 360;
const HEIGHT = 72;
const POINTS = 96;
const xOf = (hz: number) => (Math.log(hz / 20) / Math.log(1000)) * WIDTH;
const hzOf = (index: number) => 20 * 1000 ** (index / (POINTS - 1));

/** The bands that play: switched on and moving something. */
const playing = (curve: IEqSettings | undefined) =>
  curve?.enabled
    ? curve.bands.filter((band) => band.enabled && band.gainDb !== 0)
    : [];

function SoundAgentCurve({ curve }: { curve: IEqSettings | undefined }) {
  const { t } = useTranslation();
  const drawn = useMemo(() => {
    const bands = playing(curve).map((band) => ({
      frequency: band.frequency,
      coefficients: getTFCoefficients({
        type: band.type as FilterTypeEnum,
        frequency: band.frequency,
        gain: band.gainDb,
        quality: band.quality,
      }),
    }));
    if (bands.length === 0) {
      return undefined;
    }
    const gainAt = (hz: number) =>
      bands.reduce(
        (sum, { coefficients }) => sum + gainAtFrequency(hz, coefficients),
        0,
      );
    const gains = Array.from({ length: POINTS }, (_, index) =>
      gainAt(hzOf(index)),
    );
    // Room for the largest move, at least ±3 dB so a gentle curve still
    // reads as gentle rather than filling the strip.
    const reach = Math.max(
      3,
      Math.ceil(Math.max(...gains.map(Math.abs)) / 3) * 3,
    );
    const middle = HEIGHT / 2;
    const yOf = (db: number) => middle - (db / reach) * (middle - 4);
    const line = gains
      .map(
        (db, index) =>
          `${index === 0 ? 'M' : 'L'}${xOf(hzOf(index)).toFixed(1)} ${yOf(db).toFixed(1)}`,
      )
      .join(' ');
    return {
      line,
      area: `${line} L${WIDTH} ${middle} L0 ${middle} Z`,
      middle,
      dots: bands.map(({ frequency }) => ({
        x: xOf(frequency),
        y: yOf(gainAt(frequency)),
      })),
      count: bands.length,
    };
  }, [curve]);
  if (!drawn) {
    return null;
  }
  return (
    <svg
      className="sound-agent__curve"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={t('soundChat.feed.curve', { count: String(drawn.count) })}
    >
      {[100, 1000, 10000].map((hz) => (
        <line
          key={hz}
          className="sound-card__rule"
          x1={xOf(hz)}
          x2={xOf(hz)}
          y1={0}
          y2={HEIGHT}
        />
      ))}
      <line
        className="sound-agent__zero"
        x1={0}
        x2={WIDTH}
        y1={drawn.middle}
        y2={drawn.middle}
      />
      <path className="sound-agent__curve-area" d={drawn.area} />
      <path className="sound-agent__curve-line" d={drawn.line} />
      {drawn.dots.map(({ x, y }) => (
        <circle
          key={`${x.toFixed(1)}`}
          className="sound-agent__curve-dot"
          cx={x}
          cy={y}
          r={3}
        />
      ))}
    </svg>
  );
}

export default memo(SoundAgentCurve);
