/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { lookPackName } from './lookPack';

/**
 * What a looks page's search keeps (Ivan, 2026-12-17: "We need search on the
 * graph style, knobs, sliders, top wave, meters, as the DSP skin, and Windows
 * theme"). A look has a name and nothing more to search by (no maker), so the
 * name decides: the one shown in the reader's language, and the English one,
 * so a name somebody read on the site or in a film is found too.
 *
 * Accents and case do not count ("cafe" finds "Café") and every word asked
 * must be in the name, in any order: "steel blue" finds "Blued Steel".
 */

const fold = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

/** The words asked for, folded; none for an empty or blank query. */
export const lookQueryWords = (query: string): string[] =>
  fold(query)
    .split(/\s+/u)
    .filter((word) => word.length > 0);

/** Whether a look's names hold every word asked for (all of them for no words). */
export const lookMatches = (
  names: Record<string, string>,
  words: readonly string[],
  locale: string,
): boolean => {
  if (words.length === 0) {
    return true;
  }
  const shown = fold(`${lookPackName(names, locale)} ${names.en ?? ''}`);
  return words.every((word) => shown.includes(word));
};
