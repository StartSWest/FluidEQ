/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IForumPostSource } from '../../eq/people/useForumPost';
import {
  ensureGamingPeople,
  refreshGamingPostCounts,
  useGamingPeople,
} from './gamingPeople';

/**
 * A Gaming presets post's counts for the presets' own post panel
 * (`ForumPostPanel`): the Gaming Lab's file while GitHub is not asked, and
 * every live answer written back to it, so a card and its details agree.
 */
const useGamingPostSource = (post: number): IForumPostSource => {
  const people = useGamingPeople();
  return {
    held: people.profiles.find((one) => one.post === post),
    isLoading: people.state === 'loading',
    refresh: refreshGamingPostCounts,
    ensure: ensureGamingPeople,
  };
};

export default useGamingPostSource;
