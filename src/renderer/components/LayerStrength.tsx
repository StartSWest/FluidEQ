/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useTranslation } from '../utils/I18nContext';
import useHeldValue from '../utils/useHeldValue';

interface ILayerStrengthProps {
  /** In whole per cent. */
  stored: number;
  isDisabled: boolean;
  onChange: (next: number) => void;
}

/**
 * How much of a layer plays, on its chip. Apart from the row of chips, so that
 * under the hand this alone is drawn at every step (`useHeldValue`): a new
 * strength is read by some forty parts of the window, and all of them were
 * drawn again before the grip could move.
 */
const LayerStrength = ({
  stored,
  isDisabled,
  onChange,
}: ILayerStrengthProps) => {
  const { t } = useTranslation();
  const { value, change } = useHeldValue(stored, onChange);
  return (
    <input
      type="range"
      className="active-layer__strength"
      min={0}
      max={100}
      step={5}
      value={value}
      aria-label={t('voicing.strength')}
      title={t('voicing.strength')}
      disabled={isDisabled}
      style={{ '--fill': `${value}%` } as React.CSSProperties}
      onChange={(event) => change(Number(event.target.value))}
    />
  );
};

export default LayerStrength;
