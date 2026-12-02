/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { withoutInvisible } from '../../common/userPresetsFile';
import ForumError from './forumError';

/**
 * One name per preset in Community (Ivan, 2026-12-02: "we dont allow
 * duplicated names in the posts"). Two presets called the same in the
 * gallery, the Preset tab's Community group and the site's gallery read as
 * one preset posted twice, and there is no telling which is which.
 *
 * Checked in main, where every new post on the Presets board is made, so
 * Show in Community and the Forum's own compose are held to it alike.
 */

/**
 * The form two names are compared in: compatibility-folded (a full-width
 * "Ａ" is an "A"), without the invisible characters a name may carry, on one
 * line, and without case. "Dance-pop" and " dance-POP " are one name.
 */
export const presetNameKey = (name: string): string =>
  withoutInvisible(name.normalize('NFKC')).toLowerCase();

/**
 * `listedTitles` reads the titles Community lists now: the published
 * `presets.json`, open posts with a code. It is a few minutes behind GitHub,
 * so the titles of the posts made from this copy of FluidEQ are remembered
 * for the life of the process too, which covers a second press before the
 * file has caught up.
 *
 * A file that cannot be read does not stop a post: posting needs GitHub,
 * which answers for itself, and refusing every preset because a CDN file was
 * briefly away would be the larger wrong.
 */
export const createPresetNameGuard = (
  listedTitles: () => Promise<readonly string[]>,
) => {
  const postedHere = new Set<string>();
  return {
    /** Throws `name_taken` when Community already has a preset so named. */
    assertFree: async (title: string): Promise<void> => {
      const key = presetNameKey(title);
      if (postedHere.has(key)) {
        throw new ForumError(
          'name_taken',
          'A preset with this name was just posted.',
        );
      }
      let titles: readonly string[] = [];
      try {
        titles = await listedTitles();
      } catch {
        // See above: the post goes ahead and GitHub decides.
        return;
      }
      if (titles.some((listed) => presetNameKey(listed) === key)) {
        throw new ForumError(
          'name_taken',
          'Community already lists a preset with this name.',
        );
      }
    },
    /** A post made from here: its name is taken from now on. */
    remember: (title: string): void => {
      postedHere.add(presetNameKey(title));
    },
  };
};
