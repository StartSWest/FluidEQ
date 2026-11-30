/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IDspSettings, IEqSettings } from '../../../common/dsp/chain';
import {
  type IPeoplePresetRecord,
  type TCommunitySort,
  type TPeopleProblem,
} from '../../../common/presetShare/presetCommunity';
import { readPresetShareCode } from '../../../common/presetShare/presetShareCode';

/**
 * Featured and Community as the window holds them for its life: fetched the
 * first time the Preset tab or the preset picker asks, and kept. Each list
 * is one request and then none, because every request is downloaded by
 * every listener who opens the tab — the server's quota is what this spends.
 *
 * Every entry's code is read with the strict decoder a pasted code goes
 * through (`readPresetShareCode`) before it becomes a tile: an entry whose
 * code does not read is left out, and its name is the code's own, never the
 * server's.
 */

/** The prefix a people preset's id wears among the tab's and picker's ids. */
export const PEOPLE_ID_PREFIX = 'people:';

export const peopleId = (sharedId: string): string =>
  `${PEOPLE_ID_PREFIX}${sharedId}`;

export const isPeopleId = (id: string | undefined): id is string =>
  id?.startsWith(PEOPLE_ID_PREFIX) === true;

/** A shared preset read and ready to draw, try and add. */
export interface IPeoplePreset {
  /** `people:<sharedId>`, unique beside the catalogue's ids. */
  id: string;
  sharedId: string;
  name: string;
  author: string | null;
  at: string;
  likes: number;
  featured: boolean;
  settings: IDspSettings;
  curve?: IEqSettings;
}

export type TPeopleState = 'idle' | 'loading' | 'ready' | TPeopleProblem;

export interface IPeopleList {
  state: TPeopleState;
  presets: readonly IPeoplePreset[];
  /** How many the server holds for this list (Community's count). */
  total: number;
  /**
   * How many the server has sent: the next page's offset. More than
   * `presets` holds when an entry's code did not read.
   */
  fetched: number;
  /** A further page is on its way. */
  isLoadingMore: boolean;
}

export interface IPeopleSnapshot {
  featured: IPeopleList;
  community: Readonly<Record<TCommunitySort, IPeopleList>>;
  /** The search the tab's box last asked the server for. */
  search: IPeopleList & { query: string };
}

const EMPTY: IPeopleList = {
  state: 'idle',
  presets: [],
  total: 0,
  fetched: 0,
  isLoadingMore: false,
};

let snapshot: IPeopleSnapshot = {
  featured: EMPTY,
  community: { top: EMPTY, new: EMPTY, week: EMPTY },
  search: { ...EMPTY, query: '' },
};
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

/** Every people preset the window holds, for finding one by its id. */
export const findPeoplePreset = (id: string): IPeoplePreset | undefined => {
  const { featured, community, search } = snapshot;
  return [featured, community.top, community.new, community.week, search]
    .flatMap((list) => list.presets)
    .find((preset) => preset.id === id);
};

/** The records, each read by the strict decoder; those that do not read go. */
const readRecords = async (
  records: readonly IPeoplePresetRecord[],
): Promise<IPeoplePreset[]> => {
  const read = await Promise.all(
    records.map(async (record): Promise<IPeoplePreset | undefined> => {
      const code = await readPresetShareCode(record.code);
      if (!code.ok) {
        return undefined;
      }
      return {
        id: peopleId(record.id),
        sharedId: record.id,
        name: code.preset.name,
        author: record.author,
        at: record.at,
        likes: record.likes,
        featured: record.featured,
        settings: code.preset.settings,
        ...(code.preset.curve ? { curve: code.preset.curve } : {}),
      };
    }),
  );
  return read.filter((preset): preset is IPeoplePreset => !!preset);
};

const bridge = () => window.electron?.ipcRenderer;

/** The shortest search the server is asked for. */
const SEARCH_FROM = 2;

/** Featured, asked once; asked again only after it failed. */
export const ensureFeatured = async (): Promise<void> => {
  const { state } = snapshot.featured;
  const ask = bridge()?.fetchFeaturedPresets;
  if (state === 'loading' || state === 'ready' || state === 'unavailable') {
    return;
  }
  if (!ask) {
    publish({ ...snapshot, featured: { ...EMPTY, state: 'unavailable' } });
    return;
  }
  publish({ ...snapshot, featured: { ...EMPTY, state: 'loading' } });
  const answer = await ask().catch(() => undefined);
  if (!answer?.ok) {
    publish({
      ...snapshot,
      featured: { ...EMPTY, state: answer?.problem ?? 'offline' },
    });
    return;
  }
  const presets = await readRecords(answer.presets);
  publish({
    ...snapshot,
    featured: {
      ...EMPTY,
      state: 'ready',
      presets,
      total: presets.length,
      fetched: answer.presets.length,
    },
  });
};

const setCommunity = (sort: TCommunitySort, list: IPeopleList) =>
  publish({ ...snapshot, community: { ...snapshot.community, [sort]: list } });

/**
 * One of Community's orders: its first page, asked once; or, with `more`,
 * its next page, added under what is there. Pages already held are never
 * asked again.
 */
export const ensureCommunity = async (
  sort: TCommunitySort,
  more = false,
): Promise<void> => {
  const held = snapshot.community[sort];
  const ask = bridge()?.fetchCommunityPresets;
  if (held.state === 'unavailable' || held.state === 'loading') {
    return;
  }
  if (more) {
    if (
      held.state !== 'ready' ||
      held.isLoadingMore ||
      held.fetched >= held.total
    ) {
      return;
    }
  } else if (held.state === 'ready') {
    return;
  }
  if (!ask) {
    setCommunity(sort, { ...EMPTY, state: 'unavailable' });
    return;
  }
  setCommunity(
    sort,
    more ? { ...held, isLoadingMore: true } : { ...EMPTY, state: 'loading' },
  );
  // The server counts the page from what it has sent, not what read well.
  const answer = await ask(sort, '', more ? held.fetched : 0).catch(
    () => undefined,
  );
  const now = snapshot.community[sort];
  if (!answer?.ok) {
    setCommunity(
      sort,
      more
        ? { ...now, isLoadingMore: false }
        : { ...EMPTY, state: answer?.problem ?? 'offline' },
    );
    return;
  }
  const read = await readRecords(answer.page.presets);
  const kept = more ? now.presets : [];
  const seen = new Set(kept.map((preset) => preset.id));
  setCommunity(sort, {
    state: 'ready',
    presets: [...kept, ...read.filter((preset) => !seen.has(preset.id))],
    total: answer.page.total,
    fetched: (more ? now.fetched : 0) + answer.page.presets.length,
    isLoadingMore: false,
  });
};

/**
 * Community searched by name on the server, for the tab's search box: the
 * presets the window holds are only a page of it. An answer for a search
 * that has been replaced since is dropped, so typing never shows an older
 * word's results over a newer one's.
 */
export const searchCommunity = async (query: string): Promise<void> => {
  const text = query.trim();
  const ask = bridge()?.fetchCommunityPresets;
  if (text === snapshot.search.query && snapshot.search.state !== 'idle') {
    return;
  }
  // One letter matches most of Community: the presets the window holds
  // answer it, and the server is asked from the second letter on.
  if (Array.from(text).length < SEARCH_FROM || !ask) {
    publish({ ...snapshot, search: { ...EMPTY, query: text } });
    return;
  }
  publish({
    ...snapshot,
    search: { ...snapshot.search, state: 'loading', query: text },
  });
  const answer = await ask('top', text, 0).catch(() => undefined);
  if (snapshot.search.query !== text) {
    return;
  }
  if (!answer?.ok) {
    publish({
      ...snapshot,
      search: { ...EMPTY, query: text, state: answer?.problem ?? 'offline' },
    });
    return;
  }
  const presets = await readRecords(answer.page.presets);
  if (snapshot.search.query !== text) {
    return;
  }
  publish({
    ...snapshot,
    search: {
      state: 'ready',
      presets,
      total: answer.page.total,
      fetched: answer.page.presets.length,
      isLoadingMore: false,
      query: text,
    },
  });
};
