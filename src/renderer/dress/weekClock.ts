/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState } from 'react';
import { DAY_MS, trialDaysLeft } from 'common/plusTrial';
import { waitByAnimation } from '../themeShow/showWait';

/** The midnight after `now`, where this computer is. */
const midnightAfter = (now: number): number => {
  const day = new Date(now);
  return new Date(
    day.getFullYear(),
    day.getMonth(),
    day.getDate() + 1,
  ).getTime();
};

/** When what the week says next changes: a day of it gone, or midnight. */
const nextChange = (endsAt: number, now: number): number =>
  Math.min(
    midnightAfter(now),
    endsAt - (trialDaysLeft(new Date(endsAt).toISOString(), now) - 1) * DAY_MS,
  );

/**
 * The time, read again whenever the words about the week's end stop being
 * true. The days left came from main as it last worked them out, so a FluidEQ
 * left open went on saying two for a third day; and "today" was said for the
 * whole of the last twenty-four hours, though the window went tomorrow.
 */
export default function useWeekNow(endsAt: string | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  const end = endsAt === undefined ? undefined : Date.parse(endsAt);
  useEffect(() => {
    if (end === undefined || end <= now) {
      return undefined;
    }
    const read = () => setNow(Date.now());
    const wait = waitByAnimation(nextChange(end, now) - now, read);
    // A computer that slept through it is told as it wakes.
    document.addEventListener('visibilitychange', read);
    return () => {
      wait.drop();
      document.removeEventListener('visibilitychange', read);
    };
  }, [end, now]);
  return now;
}

/** Whether the week ends on this very day, or on the one after it. */
export const endsOn = (
  endsAt: string,
  now: number,
): 'today' | 'tomorrow' | 'later' => {
  const end = Date.parse(endsAt);
  const midnight = midnightAfter(now);
  if (end < midnight) {
    return 'today';
  }
  return end < midnightAfter(midnight) ? 'tomorrow' : 'later';
};

/** The hour it ends, as this language writes one. */
export const hourOf = (endsAt: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(Date.parse(endsAt));
