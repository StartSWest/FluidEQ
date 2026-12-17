import { useEffect, useSyncExternalStore } from 'react';
import type {
  IGalleryQuery,
  IGalleryScene,
  TCategoryCounts,
} from 'common/plusGallery';
import type { TGalleryListOutcome } from 'main/ipc/plusGallery';
import { recallRecent, rememberRecent } from '../utils/recentMap';
import { getAccountSnapshot, subscribeAccount } from '../account/accountStore';
import { kindForApp, type TListApp } from './galleryListApp';
import type { IBrowseFilters } from './plusNavigation';

/**
 * The gallery's lists, as the renderer holds them: one per question asked —
 * a sort, a category, a maker, a search — each kept once loaded, so going
 * from a scene's page back to the gallery shows it exactly as it was left,
 * without asking the server again.
 *
 * Lists go stale after the member publishes or unpublishes, and when the
 * Plus tab is opened on a list older than a minute; a stale list is shown as
 * it is while its refresh loads.
 *
 * ONE QUESTION, ONE REQUEST. Every list asked of the server runs the gallery's
 * query for this member, and that query is the most expensive thing the app
 * asks the server for. Opening the tab used to ask twice — the list started
 * loading, the tab then marked everything stale, and the finished load kept
 * the mark and started again — and every visit to the tab asked again however
 * recently it had. With many members that is the load that made the gallery
 * time out for all of them. A list is now refreshed on showing only once it
 * is a minute old, and never while it is already on its way.
 */

export type TGalleryListFailure = Extract<
  TGalleryListOutcome,
  { ok: false }
>['reason'];

/** A list the window asks for: never a type of its own but by `app`. */
export type TListQuery = Omit<IGalleryQuery, 'offset' | 'kind'> & {
  app?: TListApp;
};

export interface IGalleryList {
  scenes: IGalleryScene[];
  more: boolean;
  loading: boolean;
  /** Answered at least once, successfully or not. */
  loaded: boolean;
  /** The first page could not be had. */
  error?: TGalleryListFailure;
  /**
   * A later page could not be had. Kept apart from `error`: the pages already
   * on screen are still right, and a notice over them said the gallery could
   * not be loaded while it was sitting there loaded.
   */
  moreError?: TGalleryListFailure;
  /**
   * What each category holds under the list's question, where the catalog
   * on this computer answered its first page; absent from the server's.
   */
  counts?: TCategoryCounts;
}

const EMPTY_LIST: IGalleryList = {
  scenes: [],
  more: false,
  loading: false,
  loaded: false,
};

interface IListEntry {
  list: IGalleryList;
  stale: boolean;
  /** Bumped by every fresh load, so a late page of an older one is dropped. */
  generation: number;
  /** When its first page last arrived, for `refreshGalleryOnShow`. */
  fetchedAt?: number;
}

/**
 * How old a list has to be before opening the tab asks for it again. Likes
 * and new scenes are worth seeing within a minute; a member going back and
 * forth between tabs is not a reason to run the gallery query each time.
 */
export const GALLERY_REFRESH_AFTER_MS = 60_000;

const lists = new Map<string, IListEntry>();
const listeners = new Set<() => void>();
const ownerNow = () => {
  const account = getAccountSnapshot();
  return account.status === 'signed-in' ? account.identity?.id : undefined;
};
// Bind on subscription, after the account store itself has initialized.
let owner: string | undefined;
// A new account may ask the same query before the old answer lands. Request
// identities must outlive the cleared cache so that old answer cannot match.
let nextGeneration = 0;
let stopAccount = () => {};

/**
 * Lists kept at once. The key holds the search text, and the search asks for
 * each text it settles on as the member types, so without a ceiling this held
 * a page of scenes for every search ever made, for as long as the window was
 * open. Far more than the handful a member goes back to; the list let go is
 * the one shown or loaded longest ago, and seeing it again asks for it again.
 */
const KEPT_LISTS = 32;

const bridge = () => window.electron?.ipcRenderer;

export const galleryListKey = (query: TListQuery) =>
  JSON.stringify([
    query.sort,
    query.category ?? '',
    query.authorId ?? '',
    query.query ?? '',
    query.notMine === true,
    query.app ?? '',
  ]);

/**
 * What the gallery asks the server for, from what its toolbar holds and the
 * search it settled on. "Not mine yet" means nothing signed out — there is
 * nothing of the member's to compare with — so it is asked only for somebody
 * signed in.
 */
export const browseQuery = (
  filters: IBrowseFilters,
  asked: string,
  signedIn: boolean,
): TListQuery => ({
  sort: filters.sort,
  ...(filters.category ? { category: filters.category } : {}),
  ...(asked ? { query: asked } : {}),
  ...(filters.notMine && signedIn ? { notMine: true } : {}),
  ...(filters.app ? { app: filters.app } : {}),
});

/**
 * Whether the server has shown it knows when each scene first went out
 * (`firstPublishedAt` on its rows), and so answers the week's new and
 * updated scenes, Most used and "Not mine yet". Learned from the first
 * rows it sends and kept for the session: asked before, an older server
 * would answer a new order with its default one, silently, and refuse the
 * new parameter outright.
 */
let serverViews = false;

export const galleryServerViews = (): boolean => serverViews;

type TGalleryFinder = (lookId: string) => IGalleryScene | undefined;

/**
 * `findGalleryScene` as a value that is new after every change to any list
 * (`useGalleryFinder`); made again on first ask after a change.
 */
let finder: TGalleryFinder | undefined;

const notify = () => {
  finder = undefined;
  listeners.forEach((listener) => listener());
};

const bindAccount = () => {
  const next = ownerNow();
  if (next !== owner) {
    owner = next;
    lists.clear();
    notify();
  }
};

const put = (key: string, entry: IListEntry) => {
  rememberRecent(lists, key, entry, KEPT_LISTS);
  notify();
};

const request = async (query: IGalleryQuery): Promise<TGalleryListOutcome> => {
  try {
    return (
      (await bridge()?.listGallery?.(query)) ?? { ok: false, reason: 'offline' }
    );
  } catch {
    // The call itself failed — the main process went away mid-call. Without
    // an answer the list stayed "loading" for good, with no Retry to press.
    return { ok: false, reason: 'offline' };
  }
};

const load = async (query: TListQuery, offset: number) => {
  const key = galleryListKey(query);
  const current = lists.get(key);
  if (offset === 0) {
    nextGeneration += 1;
  }
  const generation = offset === 0 ? nextGeneration : (current?.generation ?? 0);
  put(key, {
    list: { ...(current?.list ?? EMPTY_LIST), loading: true },
    stale: false,
    generation,
    // A later page leaves the list as old as its first page is.
    ...(current?.fetchedAt !== undefined
      ? { fetchedAt: current.fetchedAt }
      : {}),
  });
  const { app, ...asked } = query;
  const outcome = await request({ ...asked, ...kindForApp(app), offset });
  const latest = lists.get(key);
  if (!latest || latest.generation !== generation) {
    return;
  }
  if (!outcome.ok) {
    put(key, {
      ...latest,
      list: {
        ...latest.list,
        loading: false,
        loaded: true,
        ...(offset === 0
          ? { error: outcome.reason }
          : { moreError: outcome.reason }),
      },
    });
    return;
  }
  // An answer to "Not mine yet" says so by being an answer: an older server
  // refuses the parameter. Learned from rows alone, an account that owns every
  // scene - the admin - asked it first after signing in, got none back, never
  // learned, and the gallery stayed empty under a chip it never showed (Ivan,
  // 2026-11-13: "when they get into the gallery it appears empty").
  if (
    !serverViews &&
    (query.notMine === true ||
      outcome.scenes.some((scene) => scene.firstPublishedAt !== undefined))
  ) {
    serverViews = true;
  }
  const kept = offset === 0 ? [] : latest.list.scenes;
  // A scene can move between pages while they are fetched; it is shown once.
  const seen = new Set(kept.map((scene) => scene.lookId));
  put(key, {
    ...latest,
    ...(offset === 0 ? { fetchedAt: Date.now() } : {}),
    list: {
      scenes: [
        ...kept,
        ...outcome.scenes.filter((scene) => !seen.has(scene.lookId)),
      ],
      more: outcome.more,
      loading: false,
      loaded: true,
      // The first page's counts stand for the whole list.
      ...(offset === 0 && outcome.counts ? { counts: outcome.counts } : {}),
      ...(offset !== 0 && latest.list.counts
        ? { counts: latest.list.counts }
        : {}),
    },
  });
};

/**
 * A new catalog (a publication, a takedown, the hour's counts): every list is
 * asked again, and main answers it from the new copy on this computer, so a
 * list on screen asks at once. Marking it stale alone would wait for it to be
 * shown again — the list it renders is the same object, so nothing on screen
 * would read the mark — and a scene just published would not appear until
 * the gallery was left and opened again.
 */
const catalogChanged = () => {
  lists.forEach((entry, key) =>
    lists.set(key, { ...entry, stale: true, list: { ...entry.list } }),
  );
  notify();
};

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    const offAccount = subscribeAccount(bindAccount);
    const offCatalog =
      bridge()?.onGalleryCatalogChanged?.(catalogChanged) ?? (() => undefined);
    stopAccount = () => {
      offAccount();
      offCatalog();
    };
    bindAccount();
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopAccount();
    }
  };
};

/**
 * One list of the gallery, loaded when first asked for and refreshed when
 * stale. `loadMore` asks for the next page.
 */
export const useGalleryList = (query: TListQuery) => {
  const key = galleryListKey(query);
  const list = useSyncExternalStore(
    subscribe,
    () =>
      ownerNow() === owner ? (lists.get(key)?.list ?? EMPTY_LIST) : EMPTY_LIST,
    () => EMPTY_LIST,
  );
  // With the gallery closed, an account can change before its subscription
  // clears the cache. That old entry must not suppress the new account's load.
  const entry = ownerNow() === owner ? lists.get(key) : undefined;
  const needsLoad = !entry || (entry.stale && !entry.list.loading);

  useEffect(() => {
    if (needsLoad) {
      load(query, 0).catch(() => undefined);
    } else {
      // Shown again from memory: the newest, so `KEPT_LISTS` lets go of a
      // list nobody has come back to rather than the one on screen.
      recallRecent(lists, key);
    }
    // The key is the query written out: it changes exactly when the query
    // does, which the object itself — new on every render — cannot say.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, needsLoad]);

  return {
    list,
    loadMore: () => {
      if (!list.loading && list.more) {
        load(query, list.scenes.length).catch(() => undefined);
      }
    },
    reload: () => {
      load(query, 0).catch(() => undefined);
    },
  };
};

/**
 * Every list is asked again the next time it is shown: the member published,
 * unpublished or moderated, and the lists no longer say what the server does.
 */
export const markGalleryStale = () => {
  lists.forEach((entry, key) => lists.set(key, { ...entry, stale: true }));
  notify();
};

/**
 * The Plus tab was opened: lists older than `GALLERY_REFRESH_AFTER_MS` are
 * asked again as they are shown. A list on its way, or one that arrived a
 * moment ago, is left as it is — which is also what stops the tab's own first
 * list from being asked twice.
 */
export const refreshGalleryOnShow = (now = Date.now()) => {
  let changed = false;
  lists.forEach((entry, key) => {
    if (
      entry.stale ||
      entry.list.loading ||
      (entry.fetchedAt !== undefined &&
        now - entry.fetchedAt < GALLERY_REFRESH_AFTER_MS)
    ) {
      return;
    }
    changed = true;
    lists.set(key, { ...entry, stale: true });
  });
  if (changed) {
    notify();
  }
};

/** A like or an add, reflected in every list that holds the scene. */
export const patchGalleryScene = (
  lookId: string,
  patch: Partial<Pick<IGalleryScene, 'likes' | 'liked' | 'added' | 'adds'>>,
) => {
  let changed = false;
  lists.forEach((entry, key) => {
    if (!entry.list.scenes.some((scene) => scene.lookId === lookId)) {
      return;
    }
    changed = true;
    lists.set(key, {
      ...entry,
      list: {
        ...entry.list,
        scenes: entry.list.scenes.map((scene) =>
          scene.lookId === lookId ? { ...scene, ...patch } : scene,
        ),
      },
    });
  });
  if (changed) {
    notify();
  }
};

/** The freshest copy of a scene any list holds, for a page opened on an older one. */
/** The later of two copies of one scene: its version, then when it went out. */
export const newerScene = (
  a: IGalleryScene,
  b: IGalleryScene | undefined,
): IGalleryScene => {
  if (!b) {
    return a;
  }
  if (a.version !== b.version) {
    return a.version > b.version ? a : b;
  }
  return Date.parse(b.updatedAt) > Date.parse(a.updatedAt) ? b : a;
};

/**
 * The freshest copy of a scene any list holds. It took the FIRST copy found,
 * and lists are kept oldest first, so a list loaded before a new version was
 * approved kept answering with the old one: Balloon Dawn's page said v1 while
 * the list it was opened from already said v2 (Ivan, 2026-11-13).
 */
export const findGalleryScene = (lookId: string): IGalleryScene | undefined =>
  Array.from(lists.values())
    .flatMap((entry) => entry.list.scenes)
    .filter((scene) => scene.lookId === lookId)
    .reduce<IGalleryScene | undefined>(
      (best, scene) => newerScene(scene, best),
      undefined,
    );

/**
 * The gallery's browsing list on screen, by its key: the category panel in
 * the toolbar shows that list's counts (`IGalleryList.counts`), and the
 * toolbar never sees the settled search the list was asked with.
 */
let browseKey: string | undefined;

export const showBrowseList = (key: string) => {
  if (browseKey !== key) {
    browseKey = key;
    notify();
  }
};

const browseCounts = (): TCategoryCounts | undefined =>
  browseKey === undefined ? undefined : lists.get(browseKey)?.list.counts;

/** What each category holds in the browsing list on screen, once known. */
export const useBrowseCounts = (): TCategoryCounts | undefined =>
  useSyncExternalStore(subscribe, browseCounts, browseCounts);

const currentFinder = (): TGalleryFinder => {
  finder ??= (lookId) => findGalleryScene(lookId);
  return finder;
};

/**
 * `findGalleryScene` for a component that must draw again whenever a list
 * brings something new: the look picker, whose new and updated marks, sorts
 * and categories are the gallery's word on each scene. It read the store as
 * it opened and never again, so the newest page the picker itself asks for
 * as it opens (`LookPickerMore`) landed after its rows were built, and a
 * scene published or republished that day was marked nowhere until the
 * picker was closed and opened once more.
 */
export const useGalleryFinder = (): TGalleryFinder =>
  useSyncExternalStore(subscribe, currentFinder, currentFinder);

export const useGalleryServerViews = (): boolean =>
  useSyncExternalStore(subscribe, galleryServerViews, galleryServerViews);

export const useGalleryScene = (scene: IGalleryScene): IGalleryScene =>
  useSyncExternalStore(
    subscribe,
    () => newerScene(scene, findGalleryScene(scene.lookId)),
    () => scene,
  );

/** For tests: a clean module between runs. */
export const resetGalleryStore = () => {
  stopAccount();
  stopAccount = () => {};
  lists.clear();
  listeners.clear();
  finder = undefined;
  owner = ownerNow();
  serverViews = false;
};
