/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IShowPlay, TShowUnit } from '../../common/themeShow';
import { useTranslation } from '../utils/I18nContext';
import SegmentedControl from '../widgets/SegmentedControl';
import ThemeShowInterval from './ThemeShowInterval';

/** How often the show changes and in what order. */
export default function ThemeShowSettings({
  every,
  unit,
  shuffle,
  onEvery,
  onShuffle,
}: Pick<IShowPlay, 'every' | 'unit' | 'shuffle'> & {
  onEvery: (every: number, unit: TShowUnit) => void;
  onShuffle: (shuffle: boolean) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="theme-show-set">
      <span className="theme-show-set__label">{t('themeShow.every')}</span>
      <ThemeShowInterval every={every} unit={unit} onChange={onEvery} />
      <span className="theme-show-set__label">{t('themeShow.order')}</span>
      <SegmentedControl
        name={t('themeShow.order')}
        value={shuffle ? 'shuffle' : 'list'}
        options={[
          { value: 'list', label: t('themeShow.order.list') },
          {
            value: 'shuffle',
            label: t('themeShow.order.shuffle'),
            title: t('themeShow.order.shuffle.hint'),
          },
        ]}
        onChange={(value) => onShuffle(value === 'shuffle')}
      />
    </div>
  );
}
