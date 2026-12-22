/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import {
  SHOW_EVERY_LIMITS,
  SHOW_UNITS,
  type TShowUnit,
} from '../../common/themeShow';
import { useTranslation } from '../utils/I18nContext';
import SegmentedControl from '../widgets/SegmentedControl';
import { showTimeText } from './themeShowWords';

const isUnit = (value: string): value is TShowUnit =>
  SHOW_UNITS.some((unit) => unit === value);

/** A press of − or +: five of the small units, one of the large. */
const STEP: Record<TShowUnit, number> = {
  seconds: 5,
  minutes: 1,
  hours: 1,
  days: 1,
};

/** How often the show changes: a number and its unit. */
export default function ThemeShowInterval({
  every,
  unit,
  onChange,
}: {
  every: number;
  unit: TShowUnit;
  onChange: (every: number, unit: TShowUnit) => void;
}) {
  const { t, locale } = useTranslation();
  // What is being typed, until the field is left: held to the limits at each
  // key, a 3 on its way to 30 would become 10.
  const [typed, setTyped] = useState<string>();
  const [least, most] = SHOW_EVERY_LIMITS[unit];
  const settle = () => {
    const number = Number(typed);
    if (typed !== undefined && typed.trim() !== '' && Number.isFinite(number)) {
      onChange(number, unit);
    }
    setTyped(undefined);
  };
  return (
    <span className="theme-show-every">
      <span className="theme-show-step">
        <button
          type="button"
          aria-label={t('themeShow.every.less')}
          disabled={every <= least}
          onClick={() => onChange(every - STEP[unit], unit)}
        >
          −
        </button>
        <input
          type="text"
          inputMode="numeric"
          maxLength={3}
          aria-label={`${t('themeShow.every')}: ${showTimeText(locale, { every, unit })}`}
          value={typed ?? String(every)}
          onChange={(event) => setTyped(event.target.value.replace(/\D/g, ''))}
          onBlur={settle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
        />
        <button
          type="button"
          aria-label={t('themeShow.every.more')}
          disabled={every >= most}
          onClick={() => onChange(every + STEP[unit], unit)}
        >
          +
        </button>
      </span>
      <SegmentedControl
        name={t('themeShow.every.unit')}
        value={unit}
        options={SHOW_UNITS.map((value) => ({
          value,
          label: t(`themeShow.unit.${value}`),
        }))}
        onChange={(next) => {
          if (isUnit(next)) {
            onChange(every, next);
          }
        }}
      />
    </span>
  );
}
