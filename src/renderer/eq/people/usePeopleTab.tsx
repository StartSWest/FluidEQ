/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useMemo, useState } from 'react';
import {
  COMMUNITY_PAGE,
  matchesPeopleSearch,
  sortCommunity,
  type TCommunitySort,
} from '../../../common/presetShare/presetCommunity';
import type { ErrorDescription } from '../../../common/errors';
import type { IDspCatalogEntry } from '../../dsp/dspPresetCatalog';
import { useForum } from '../../forum/forumStore';
import { openForumTopic } from '../../forum/presetTopic';
import { useFluidEqLayers } from '../../utils/FluidEqContext';
import useAddSharedPreset from '../ownPresets/share/useAddSharedPreset';
import type { IPresetCurveDesign } from '../presetCard/presetCardDrawing';
import PeoplePresetNotes from './PeoplePresetNotes';
import PeoplePresetTile from './PeoplePresetTile';
import {
  ensurePeople,
  featuredOf,
  usePeoplePresets,
  type IPeoplePreset,
  type TPeopleState,
} from './peoplePresets';
import usePeopleTrial from './usePeopleTrial';

export type TPeopleGroup = 'featured' | 'community';

export const isPeopleGroup = (group: string): group is TPeopleGroup =>
  group === 'featured' || group === 'community';

/** A people group as its grid draws it: what shows, and whether more does. */
export interface IPeopleList {
  state: TPeopleState;
  /** The tiles shown: a page of the order, or all of it after More. */
  presets: readonly IPeoplePreset[];
  /** How many the order holds in all. */
  total: number;
  hasMore: boolean;
}

interface IPeopleTabOptions {
  catalog: readonly IDspCatalogEntry[];
  query: string;
  isDisabled: boolean;
  curveDesign: IPresetCurveDesign;
  onPoint: (id: string) => void;
}

/**
 * Featured and Community in the Preset tab: the two lists, which order
 * Community is in, how much of it shows, the trial, Add, and the tiles and
 * notes they are drawn with — everything the tab needs from "From people",
 * so the tab itself only places them.
 *
 * The forum's community file is asked for when the tab first opens and kept
 * for the window's life (`peoplePresets.ts`); the orders, the search and More
 * are all worked out here on what it held, with no request of their own.
 */
const usePeopleTab = ({
  catalog,
  query,
  isDisabled,
  curveDesign,
  onPoint,
}: IPeopleTabOptions) => {
  const { setGlobalError } = useFluidEqLayers();
  const { auth } = useForum();
  const people = usePeoplePresets();
  const trial = usePeopleTrial();
  const add = useAddSharedPreset();
  const [sort, setSort] = useState<TCommunitySort>('top');
  const [limit, setLimit] = useState(COMMUNITY_PAGE);
  // This week is the week up to the moment the tab opened: an order that
  // moved while it was being read would move tiles under the pointer.
  const [now] = useState(() => Date.now());

  useEffect(() => {
    ensurePeople().catch(() => undefined);
  }, []);
  // Another order starts from its first page again.
  useEffect(() => setLimit(COMMUNITY_PAGE), [sort]);

  const sorted = useMemo(
    () => sortCommunity(people.presets, sort, now),
    [people.presets, sort, now],
  );
  const picks = useMemo(
    () => sortCommunity(featuredOf(people.presets), 'top', now),
    [people.presets, now],
  );
  const featured: IPeopleList = {
    state: people.state,
    presets: picks,
    total: picks.length,
    hasMore: false,
  };
  const community: IPeopleList = {
    state: people.state,
    presets: sorted.slice(0, limit),
    total: sorted.length,
    hasMore: sorted.length > limit,
  };
  const listOf = (group: TPeopleGroup): IPeopleList =>
    group === 'featured' ? featured : community;
  // Featured is a group once it holds a pick, as an empty Favourites is
  // none; Community always is, so its grid can say it is empty or offline.
  const groups: TPeopleGroup[] = [
    ...(picks.length > 0 ? (['featured'] as const) : []),
    'community',
  ];

  const find = (id: string | undefined): IPeoplePreset | undefined =>
    id === undefined
      ? undefined
      : people.presets.find((preset) => preset.id === id);
  const searched = sortCommunity(
    people.presets.filter((preset) => matchesPeopleSearch(preset, query)),
    'top',
    now,
  );

  const keptPosts = new Map(
    catalog.flatMap((entry) =>
      entry.group === 'saved' && entry.forumPost
        ? [[entry.forumPost.post, entry.forumPost.own] as const]
        : [],
    ),
  );
  const viewer = auth.status === 'signed-in' ? auth.viewer.login : undefined;
  const isOwn = (preset: IPeoplePreset) =>
    keptPosts.get(preset.post) === true ||
    (viewer !== undefined &&
      viewer.toLowerCase() === preset.author.toLowerCase());

  /** Pressed: tried; pressed again while it plays, the listener's sound back. */
  const press = (preset: IPeoplePreset) => {
    if (trial.trying === preset.id) {
      trial.stop();
    } else if (trial.canTry) {
      trial.start(preset);
    }
  };

  const keep = async (preset: IPeoplePreset) => {
    trial.forget();
    try {
      await add(
        {
          name: preset.name,
          settings: preset.settings,
          ...(preset.curve ? { curve: preset.curve } : {}),
        },
        // Kept with its post: its notes show the post's likes and comments,
        // and never offer to post somebody else's preset as the listener's.
        { forumPost: { post: preset.post, own: false } },
      );
    } catch (error) {
      setGlobalError(error as ErrorDescription);
      throw error;
    }
  };

  const tile = (preset: IPeoplePreset) => (
    <PeoplePresetTile
      key={preset.id}
      preset={preset}
      design={curveDesign}
      isPlaying={trial.trying === preset.id}
      isDisabled={isDisabled}
      onPress={() => press(preset)}
      onPoint={() => onPoint(preset.id)}
      onAdd={() => {
        keep(preset).catch(() => undefined);
      }}
      onOpenPost={() => openForumTopic(preset.post)}
      onReport={() => {
        window.open(preset.url, '_blank', 'noopener');
      }}
    />
  );

  const notes = (preset: IPeoplePreset) => (
    <PeoplePresetNotes
      preset={preset}
      isTrying={trial.trying === preset.id}
      canTry={trial.canTry}
      isInYours={keptPosts.has(preset.post)}
      isOwn={isOwn(preset)}
      isDisabled={isDisabled}
      onAdd={() => keep(preset)}
    />
  );

  return {
    groups,
    listOf,
    /** The rail's count: all of Community, whichever order is showing. */
    railListOf: (group: TPeopleGroup): IPeopleList =>
      group === 'featured'
        ? featured
        : { ...community, total: people.presets.length },
    sort,
    setSort,
    /** Searching: the community presets held whose words match. */
    searched,
    find,
    trying: trial.trying,
    press,
    /** The listener's own sound back: Featured and Community left. */
    stop: trial.stop,
    tile,
    notes,
    retry: () => {
      ensurePeople().catch(() => undefined);
    },
    more: () => setLimit((shown) => shown + COMMUNITY_PAGE),
  };
};

export default usePeopleTab;
