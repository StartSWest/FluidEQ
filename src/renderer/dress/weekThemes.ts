/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { readStored, removeStored, writeStored } from '../utils/graphStorage';

/**
 * THE THEMES WORN IN THE FREE WEEK, in the order they were first put on: its
 * last days show the ones still to be tried, and its end the ones that were.
 * For the account that wore them, on this computer alone, and gone with the
 * rest of the week (`weekStore.dropWeek`).
 */
interface IWeekThemes {
  account: string;
  /** The week they were worn in, by its end: a later one starts again. */
  endsAt: string;
  themes: readonly string[];
}

const KEY = 'fluideq.weekThemes';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const read = (): IWeekThemes | undefined => {
  const raw = readStored(KEY);
  if (raw === null) {
    return undefined;
  }
  try {
    const kept: unknown = JSON.parse(raw);
    return isRecord(kept) &&
      typeof kept.account === 'string' &&
      typeof kept.endsAt === 'string' &&
      Array.isArray(kept.themes)
      ? {
          account: kept.account,
          endsAt: kept.endsAt,
          themes: kept.themes.filter((id) => typeof id === 'string'),
        }
      : undefined;
  } catch {
    // Not what was written: nothing is known of that week.
    return undefined;
  }
};

/** The themes this account wore in its week, the first one first. */
export const themesOfWeek = (
  account: string | undefined,
): readonly string[] => {
  const kept = account === undefined ? undefined : read();
  return kept && kept.account === account ? kept.themes : [];
};

export const noteWeekTheme = (
  account: string,
  endsAt: string,
  theme: string,
) => {
  const kept = read();
  const themes =
    kept && kept.account === account && kept.endsAt === endsAt
      ? kept.themes
      : [];
  if (!themes.includes(theme)) {
    writeStored(
      KEY,
      JSON.stringify({ account, endsAt, themes: [...themes, theme] }),
    );
  }
};

export const forgetWeekThemes = () => removeStored(KEY);
