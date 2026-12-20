/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { useTranslation } from '../utils/I18nContext';
import '../styles/ToneTiltEnds.scss';

/**
 * Tilt's dial with the two ways it turns the sound written either side of
 * its reading, warmer to the left and brighter to the right, the way a tilt
 * control on a console is engraved. Bass or Treble says where it acts; Tilt
 * acts everywhere at once, and its name alone does not say which way is which.
 * The word on the side the dial is turned to lights as the reading does.
 *
 * The words only label what the dial's hint and reading already say, so a
 * screen reader is spared them.
 */
const ToneTiltEnds = ({
  value,
  isDisabled,
  children,
}: {
  /** The dial's value: below zero lights Warm, above it Bright. */
  value: number;
  isDisabled: boolean;
  /** The dial itself, as the surface draws its other tone dials. */
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  const end = (side: 'warm' | 'bright', isLit: boolean) => (
    <span
      className={`tone-tilt__end tone-tilt__end--${side}${isLit ? ' is-lit' : ''}`}
      aria-hidden="true"
    >
      {t(side === 'warm' ? 'eq.tone.tiltWarm' : 'eq.tone.tiltBright')}
    </span>
  );
  return (
    <div className={`tone-tilt${isDisabled ? ' is-disabled' : ''}`}>
      {end('warm', value < 0)}
      {children}
      {end('bright', value > 0)}
    </div>
  );
};

export default ToneTiltEnds;
