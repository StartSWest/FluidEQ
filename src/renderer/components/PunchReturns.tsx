/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { IPunch, TPunchReturn } from 'common/punch';
import { DeviceHand, useDeviceControl } from '../device/deviceStage';
import { useTranslation } from '../utils/I18nContext';

/**
 * The two returns, each drawn as what the level does after a hit: straight up
 * and over (Tight, back at once) or one straight climb (Breathe, back over
 * the beat). Drawings and not words (Ivan, 2026-12-13): "Breathe" beside
 * "Tight" does not fit the side bar's strip in English, and less in German
 * or Russian.
 */
const RETURNS: ReadonlyArray<{
  value: TPunchReturn;
  name: TranslationKey;
  hint: TranslationKey;
  path: string;
}> = [
  {
    value: 'tight',
    name: 'sidebar.punch.tight',
    hint: 'sidebar.punch.tightHint',
    path: 'M3 15 C5 6 8 4.5 21 4.5',
  },
  {
    value: 'breathe',
    name: 'sidebar.punch.breathe',
    hint: 'sidebar.punch.breatheHint',
    path: 'M3 15 L21 4.5',
  },
];

interface IPunchReturnsProps {
  shown: IPunch;
  isDisabled: boolean;
  onWrite: (punch: IPunch) => Promise<void>;
  /** The surface's own class for the pair: each draws it at its own size. */
  className: string;
}

/**
 * Punch's two returns as one radio pair, wherever Punch stands: the side
 * bar's group and the Compact player's line draw the same pair at their own
 * sizes. Dimmed while the amount is 0: there is nothing to come back from.
 */
const PunchReturns = ({
  shown,
  isDisabled,
  onWrite,
  className,
}: IPunchReturnsProps) => {
  const { t } = useTranslation();
  useDeviceControl('punch.kind', { value: shown.character });
  return (
    <div
      className={className}
      role="radiogroup"
      aria-label={t('sidebar.punch.return')}
    >
      {RETURNS.map(({ value, name, hint, path }) => (
        <DeviceHand key={value} id={`punch.kind=${value}`}>
          <button
            type="button"
            role="radio"
            aria-checked={shown.character === value}
            aria-label={t(name)}
            title={t(hint)}
            disabled={isDisabled || shown.db === 0}
            className={shown.character === value ? 'is-selected' : undefined}
            onClick={() => {
              onWrite({ ...shown, character: value }).catch(() => undefined);
            }}
          >
            <svg viewBox="0 0 24 19" aria-hidden="true">
              {/* The hit the level comes back from, drawn faint by each surface
                so the return is the line that is read. */}
              <path d="M3 4.5 V15" className="punch-returns__hit" />
              <path d={path} />
            </svg>
          </button>
        </DeviceHand>
      ))}
    </div>
  );
};

export default PunchReturns;
