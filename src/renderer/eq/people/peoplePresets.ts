/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IDspSettings, IEqSettings } from '../../../common/dsp/chain';
import {
  sortCommunity,
  type IForumPresetComment,
  type IForumPresetRecord,
} from '../../../common/presetShare/presetCommunity';
import { readPresetShareCode } from '../../../common/presetShare/presetShareCode';

/**
 * Featured and Community as the window holds them for its life: the forum's
 * Presets posts that carry a code (`presets.json`, published by the
 * repository's own workflow), fetched the first time the Preset tab or a
 * preset picker asks, and kept. One file, one request a window's life,
 * cached by ETag in main; the orders, the search and the paging are all done
 * here, on what the file held. Nothing of FluidEQ's server is asked.
 *
 * Every entry's code is read with the strict decoder a pasted code goes
 * through (`readPresetShareCode`) before it becomes a tile: an entry whose
 * code does not read is left out, and its name is the code's own, never the
 * post's title.
 */

/** The prefix a people preset's id wears among the tab's and picker's ids. */
export const PEOPLE_ID_PREFIX = 'people:';

export const peopleId = (post: number): string => `${PEOPLE_ID_PREFIX}${post}`;

export const isPeopleId = (id: string | undefined): id is string =>
  id?.startsWith(PEOPLE_ID_PREFIX) === true;

/** A community preset read and ready to draw, try and add. */
export interface IPeoplePreset {
  /** `people:<post>`, unique beside the catalogue's ids. */
  id: string;
  /** Its discussion's number on GitHub. */
  post: number;
  url: string;
  name: string;
  /** The post's title, which a search also reads. */
  title: string;
  /** The sharer's GitHub login. */
  author: string;
  at: string;
  /** Its 👍 on the forum: its likes. */
  votes: number;
  /** Its comments: its reviews. */
  replies: number;
  latest: readonly IForumPresetComment[];
  featured: boolean;
  settings: IDspSettings;
  curve?: IEqSettings;
}

/** `offline`: the file could not be had, and nothing is held from before. */
export type TPeopleState = 'idle' | 'loading' | 'ready' | 'offline';

export interface IPeopleSnapshot {
  state: TPeopleState;
  /** Every community preset that read, newest post first. */
  presets: readonly IPeoplePreset[];
}

let snapshot: IPeopleSnapshot = { state: 'idle', presets: [] };
const listeners = new Set<() => void>();

const publish = (next: IPeopleSnapshot) => {
  snapshot = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePeoplePresets = (): IPeopleSnapshot =>
  useSyncExternalStore(subscribe, () => snapshot);

/** The picks: Community's posts labelled `featured`. */
export const featuredOf = (
  presets: readonly IPeoplePreset[],
): IPeoplePreset[] => presets.filter((preset) => preset.featured);

/** Every community preset, most liked first: the pickers' short lists. */
export const topPeople = (presets: readonly IPeoplePreset[]): IPeoplePreset[] =>
  sortCommunity(presets, 'top', Date.now());

/** One people preset the window holds, by its id. */
export const findPeoplePreset = (id: string): IPeoplePreset | undefined =>
  snapshot.presets.find((preset) => preset.id === id);

/** The community preset a post is, when the window holds it. */
export const findPeoplePost = (post: number): IPeoplePreset | undefined =>
  snapshot.presets.find((preset) => preset.post === post);

/** The records, each read by the strict decoder; those that do not read go. */
export const readPeopleRecords = async (
  records: readonly IForumPresetRecord[],
): Promise<IPeoplePreset[]> => {
  const read = await Promise.all(
    records.map(async (record): Promise<IPeoplePreset | undefined> => {
      const code = await readPresetShareCode(record.code);
      if (!code.ok) {
        return undefined;
      }
      return {
        id: peopleId(record.post),
        post: record.post,
        url: record.url,
        name: code.preset.name,
        title: record.title,
        author: record.author,
        at: record.at,
        votes: record.votes,
        replies: record.replies,
        latest: record.latest,
        featured: record.featured,
        settings: code.preset.settings,
        ...(code.preset.curve ? { curve: code.preset.curve } : {}),
      };
    }),
  );
  return read.filter((preset): preset is IPeoplePreset => !!preset);
};

/**
 * The file, asked for once; asked again only after it could not be had.
 * The tab, the plate's panel and the player's picker all call this, and
 * share the one request.
 */
export const ensurePeople = async (): Promise<void> => {
  const ask = window.electron?.ipcRenderer?.forumPresetFeed;
  if (snapshot.state === 'loading' || snapshot.state === 'ready') {
    return;
  }
  if (!ask) {
    // No bridge (a test, a harness without one): no presets, and no error.
    publish({ state: 'ready', presets: [] });
    return;
  }
  publish({ ...snapshot, state: 'loading' });
  const answer = await ask().catch(() => undefined);
  if (!answer?.ok) {
    publish({ state: 'offline', presets: [] });
    return;
  }
  publish({ state: 'ready', presets: await readPeopleRecords(answer.presets) });
};

/**
 * A preset the listener has just posted, listed at once: the file only
 * learns of it when the workflow next runs, and the window reads it once.
 */
export const addPostedPreset = (preset: IPeoplePreset): void => {
  if (snapshot.state !== 'ready') {
    return;
  }
  publish({
    ...snapshot,
    presets: [
      preset,
      ...snapshot.presets.filter((one) => one.post !== preset.post),
    ],
  });
};

/** A post the listener took out of Community, gone from the lists at once. */
export const dropPostedPreset = (post: number): void => {
  if (!snapshot.presets.some((one) => one.post === post)) {
    return;
  }
  publish({
    ...snapshot,
    presets: snapshot.presets.filter((one) => one.post !== post),
  });
};

/** A post's likes and comments as GitHub answered just now. */
export const refreshPostCounts = (
  post: number,
  counts: { votes: number; replies: number },
): void => {
  const held = snapshot.presets.find((one) => one.post === post);
  if (
    !held ||
    (held.votes === counts.votes && held.replies === counts.replies)
  ) {
    return;
  }
  publish({
    ...snapshot,
    presets: snapshot.presets.map((one) =>
      one.post === post ? { ...one, ...counts } : one,
    ),
  });
};

/** Back to the start, for tests. */
export const resetPeoplePresets = (): void => {
  publish({ state: 'idle', presets: [] });
};
