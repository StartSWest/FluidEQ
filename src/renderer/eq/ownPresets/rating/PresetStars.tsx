/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties } from 'react';
import MenuIcon from '../../../icons/MenuIcon';

const FIVE = [1, 2, 3, 4, 5] as const;

interface IPresetStarsProps {
  /** 0 to 5, fractions lighting part of a star: 4.6 lights four and three fifths. */
  value: number;
  /** What a screen reader says for the row: "4.6 out of 5". */
  label: string;
  className?: string;
}

/**
 * Five stars, lit to a rating: a row of dim stars and the same row lit on
 * top of it, cut to the rating's share of the row's width. The favourite
 * star's glyph and gold (`$ink-star`), filled.
 */
const PresetStars = ({ value, label, className }: IPresetStarsProps) => {
  const share = Math.min(Math.max(value, 0), 5) / 5;
  const style = { '--preset-stars-lit': `${share * 100}%` } as CSSProperties;
  return (
    <span
      className={`preset-stars${className ? ` ${className}` : ''}`}
      role="img"
      aria-label={label}
      style={style}
    >
      <span className="preset-stars__row" aria-hidden="true">
        {FIVE.map((n) => (
          <MenuIcon key={n} name="star" className="preset-stars__star" />
        ))}
      </span>
      <span className="preset-stars__row is-lit" aria-hidden="true">
        {FIVE.map((n) => (
          <MenuIcon key={n} name="star" className="preset-stars__star" />
        ))}
      </span>
    </span>
  );
};

export default PresetStars;
