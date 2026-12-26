/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { lookPackName } from '../../common/lookPack';
import {
  NO_THEME,
  type IShowItem,
  type IShowPlay,
  type TShowUnit,
} from '../../common/themeShow';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';

/** Each unit as the language's own number formats call it. */
const INTL_UNIT: Record<TShowUnit, string> = {
  seconds: 'second',
  minutes: 'minute',
  hours: 'hour',
  days: 'day',
};

/** "30 seconds", in the language's own words and plural. */
export const showTimeText = (
  locale: string,
  { every, unit }: Pick<IShowPlay, 'every' | 'unit'>,
): string =>
  new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: INTL_UNIT[unit],
    unitDisplay: 'long',
  }).format(every);

const HOUR_S = 3600;
const DAY_S = 24 * HOUR_S;

/** What is left of a wait: 0:18 under an hour, then whole hours, then days. */
export const showLeftText = (locale: string, leftMs: number): string => {
  const seconds = Math.max(0, Math.ceil(leftMs / 1000));
  if (seconds < HOUR_S) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }
  return seconds < DAY_S
    ? showTimeText(locale, {
        every: Math.ceil(seconds / HOUR_S),
        unit: 'hours',
      })
    : showTimeText(locale, { every: Math.ceil(seconds / DAY_S), unit: 'days' });
};

/**
 * A theme of the show by its name: as the account's file or the Store calls
 * it now, or as it was called when it was put in the show.
 */
export const useShowName = (): ((
  item: Pick<IShowItem, 'id'> & Partial<IShowItem>,
) => string) => {
  const { t, locale } = useTranslation();
  const { packs, listing } = useLookStore();
  return ({ id, names }) => {
    if (id === NO_THEME) {
      return t('themeShow.none');
    }
    const known =
      packs.find((pack) => pack.id === id)?.names ??
      listing.find((look) => look.id === id)?.names ??
      names ??
      {};
    return lookPackName(known, locale) || id;
  };
};
