/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The presets the listener put on last, newest first, for the titlebar's
 * preset list to offer under None (Ivan, 2026-12-10: "add top 5 last used so
 * it's easy to switch from None to last used").
 *
 * Ids only, as the starred ones are kept (`favouriteDspPresets.ts`), and one
 * that names nothing any more is simply never shown. What the listener
 * picks, and what a song or an album plays with (Ivan, 2026-12-11: "album
 * sound needs to show here as last used"); never what a game lends, which is
 * the Gaming Lab's.
 */
const STORAGE_KEY = 'fluideq.dsp.lastUsedPresets.v1';

/** One over the five shown, because the one playing is not among them. */
const KEPT = 6;

const isId = (value: unknown): value is string =>
  typeof value === 'string' && value !== '';

export const readLastUsedPresets = (): string[] => {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? '[]',
    );
    return Array.isArray(parsed)
      ? [...new Set(parsed.filter(isId))].slice(0, KEPT)
      : [];
  } catch {
    // Unreadable is the same answer as none.
    return [];
  }
};

/** These were just used, the last of them last; None is not a preset. */
export const noteUsedPresets = (
  ids: ReadonlyArray<string | undefined>,
): void => {
  const used = ids.filter(isId).filter((id) => id !== 'none');
  if (used.length === 0) {
    return;
  }
  const next = [
    ...new Set([...used.reverse(), ...readLastUsedPresets()]),
  ].slice(0, KEPT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    // eslint-disable-next-line no-console -- context-rich error before it is dropped; the preset still goes on
    console.error('Could not remember the preset just used', error);
  }
};
