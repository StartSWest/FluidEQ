import { useSyncExternalStore } from 'react';
import {
  FLUIDEQ_CREATOR_ID,
  type IGalleryQuery,
  type IGalleryScene,
  type TGallerySort,
  type TPlusCategory,
} from 'common/plusGallery';
import type { TListApp } from './galleryListApp';
import {
  readStored,
  readStoredFlag,
  removeStored,
  writeStored,
} from '../utils/graphStorage';
import {
  getAccountSignIns,
  getAccountSnapshot,
  subscribeAccount,
} from '../account/accountStore';

/**
 * Where the member is inside the Plus tab: which place in its rail — the
 * Visualizers gallery, the Studio or the lighting — and in the gallery which
 * page.
 *
 * Kept outside the components so it outlives them. The tab unmounts whenever
 * another one is chosen in the title bar, and coming back should find the
 * scene or the maker that was open, not the top of the gallery. Kept here
 * too so a gallery page can send the member to the Studio.
 *
 * The place is also remembered across a reload and a restart. The window
 * already reopens on the Plus tab it was left on, and it then always showed
 * the Visualizers, so somebody working in the Studio or on the lighting was
 * sent away from it every time the window reloaded.
 */

// The Store (Ivan, 2026-12-11/12) keeps the tab's three places and adds its
// own: what is featured, a shelf for every kind of look it sells (graph
// styles, knobs, sliders, DSP skins, window themes), and the looks the
// account has. The Studio stays a place, opened from Scenes' Create scene
// rather than from the rail.
export const PLUS_PLACES = [
  'visualizers',
  'studio',
  'lighting',
  'featured',
  'graphs',
  'knobs',
  'sliders',
  'waves',
  'meters',
  'rack',
  'theme',
  'yours',
] as const;
export type TPlusPlace = (typeof PLUS_PLACES)[number];

const PLACE_KEY = 'fluideq.plusPlace';

/**
 * The Store opens on Featured at every sign-in (Ivan, 2026-12-14: "after
 * login" it kept opening on Scenes, because the front was shown once per
 * install and his had been spent). A sign-in is an account arriving after
 * this window knew it was signed out; a session restored at start-up is not
 * one, and reopens where it was left. A member updating to the 2.7 Store
 * with a restored session still lands on the front once, kept by this flag.
 * One working in the Studio or on the lighting stays there; the front waits
 * for the next account the window binds.
 */
const FRONT_SHOWN_KEY = 'fluideq.storeFrontShown';

const isPlusPlace = (value: unknown): value is TPlusPlace =>
  typeof value === 'string' &&
  (PLUS_PLACES as readonly string[]).includes(value);

/**
 * The place last opened, or Featured when none was or it is not a place (an
 * admin place remembered from a development build before 2.6 among them).
 * Featured, not the gallery: a first start and a start after Reset all
 * settings open the Store's front (Ivan, 2026-12-15: "it needs to stand at
 * featured", after a reset left the tab on Scenes).
 */
const storedPlace = (): TPlusPlace => {
  const stored = readStored(PLACE_KEY);
  return isPlusPlace(stored) ? stored : 'featured';
};

export interface IMakerRef {
  authorId: string;
  name: string | null;
  handle: string | null;
}

/**
 * FluidEQ's page in the gallery: every one of its scenes. Named as the
 * gallery names FluidEQ on every official scene.
 */
export const FLUIDEQ_MAKER: IMakerRef = {
  authorId: FLUIDEQ_CREATOR_ID,
  name: 'FluidEQ',
  handle: 'fluideq',
};

export type TGalleryPage =
  | { kind: 'browse' }
  | {
      kind: 'scene';
      scene: IGalleryScene;
      /**
       * The list the scene was opened from, so its page can step to the one
       * before and after it without going back to that list.
       */
      from?: Omit<IGalleryQuery, 'offset'>;
    }
  | { kind: 'maker'; maker: IMakerRef }
  | { kind: 'mine' };

/** A page's own name, for what is remembered about it. */
export const galleryPageKey = (page: TGalleryPage) => {
  switch (page.kind) {
    case 'scene':
      return `scene:${page.scene.lookId}`;
    case 'maker':
      return `maker:${page.maker.authorId}`;
    default:
      return page.kind;
  }
};

/** The gallery's front page as the member left it: sort, category, search. */
export interface IBrowseFilters {
  sort: TGallerySort;
  category?: TPlusCategory;
  text: string;
  /** "Not mine yet": only the scenes this member cannot play yet. */
  notMine?: boolean;
  /**
   * Which app's scenes: absent, those made for FluidEQ, as the gallery
   * always opened; FluidWallpapers' alone, or both (`TListApp`).
   */
  app?: TListApp;
}

interface IPlusNavigation {
  place: TPlusPlace;
  page: TGalleryPage;
  filters: IBrowseFilters;
}

/**
 * The order the gallery opens on, every time it is opened (Ivan, 2026-11-09:
 * "gallery newest is always default"). A member may pick another for the
 * visit — from the list to a scene and back keeps it — and the next visit
 * starts on Newest again; no choice is remembered past the visit.
 */
export const OPENING_SORT: TGallerySort = 'new';

const INITIAL: IPlusNavigation = {
  place: 'visualizers',
  page: { kind: 'browse' },
  filters: { sort: OPENING_SORT, text: '' },
};

/**
 * The filters as a new visit finds them: Newest, and every scene - "Not mine
 * yet" off - the rest as they were. Left on from an earlier visit, that
 * filter made a member who owns every scene find the gallery empty, and it
 * read as the scenes not loading (Ivan, 2026-11-15).
 */
const opened = (filters: IBrowseFilters): IBrowseFilters =>
  filters.sort === OPENING_SORT && filters.notMine !== true
    ? filters
    : { ...filters, sort: OPENING_SORT, notMine: undefined };

let navigation: IPlusNavigation = { ...INITIAL, place: storedPlace() };
const listeners = new Set<() => void>();
// Reading the account at import time couples otherwise independent startup stores.
let owner: string | undefined;
/** The sign-ins already answered: `getAccountSignIns` at the last bind. */
let signInsSeen = 0;
let stopAccount = () => {};

const publish = (next: IPlusNavigation) => {
  if (next.place !== navigation.place) {
    writeStored(PLACE_KEY, next.place);
  }
  navigation = next;
  listeners.forEach((listener) => listener());
};

const bindAccount = () => {
  const next = getAccountSnapshot().identity?.id;
  const signIns = getAccountSignIns();
  // The same account signing out and back in while the Store was not on
  // screen leaves `owner` as it was: the count is what says it happened.
  if (next !== owner || signIns !== signInsSeen) {
    const signedIn = signIns !== signInsSeen;
    owner = next;
    signInsSeen = signIns;
    // A saved scene page carries the previous account's likes and actions.
    // Keep the chosen workspace (including a guest's Studio destination),
    // but open a fresh gallery page for the next account. "Not mine yet" was
    // the previous account's "mine": the next one starts on every scene, and
    // a landing that means it for this account (`openNotMineYet`) binds the
    // account first and sets it after.
    const { notMine: _previous, ...filters } = navigation.filters;
    const working =
      navigation.place === 'studio' || navigation.place === 'lighting';
    const front =
      next !== undefined &&
      getAccountSnapshot().status === 'signed-in' &&
      !working &&
      (signedIn || !readStoredFlag(FRONT_SHOWN_KEY));
    if (front) {
      writeStored(FRONT_SHOWN_KEY, 'true');
    }
    publish({
      ...navigation,
      place: front ? 'featured' : navigation.place,
      page: { kind: 'browse' },
      filters,
    });
  }
};

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    stopAccount = subscribeAccount(bindAccount);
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

export const usePlusNavigation = (): IPlusNavigation =>
  useSyncExternalStore(
    subscribe,
    () => navigation,
    () => INITIAL,
  );

/** The place open now, for code that is not a component. */
export const plusPlace = (): TPlusPlace => navigation.place;

export const openPlusPlace = (place: TPlusPlace) => {
  bindAccount();
  if (place !== navigation.place) {
    publish({
      ...navigation,
      place,
      // Back to the gallery from the Studio or the lighting is a new visit.
      filters:
        place === 'visualizers'
          ? opened(navigation.filters)
          : navigation.filters,
    });
  }
};

/**
 * The Plus tab opened from the title bar, or the window from a restart: a
 * new visit to whatever place it shows, so the gallery's order is Newest
 * again. The page open in it is kept — coming back finds the scene that was
 * open — and so are its category and search.
 */
export const plusTabOpened = () => {
  bindAccount();
  const filters = opened(navigation.filters);
  if (filters !== navigation.filters) {
    publish({ ...navigation, filters });
  }
};

/** Shows a gallery page in place of the one showing. */
export const openGalleryPage = (page: TGalleryPage) => {
  bindAccount();
  publish({
    ...navigation,
    place: 'visualizers',
    page,
    // Sent here from elsewhere — the graph's looks, an update notice — is a
    // visit of its own; from the gallery's own list it is the same visit.
    filters:
      navigation.place === 'visualizers'
        ? navigation.filters
        : opened(navigation.filters),
  });
};

/**
 * The gallery's front page showing only the scenes this member cannot play
 * yet, every scene of them: no category, no search. Where the starter
 * credits, once claimed, are spent (Ivan, 2026-11-13).
 */
export const openNotMineYet = () => {
  bindAccount();
  publish({
    ...navigation,
    place: 'visualizers',
    page: { kind: 'browse' },
    filters: { sort: navigation.filters.sort, text: '', notMine: true },
  });
};

/**
 * The gallery's front page filed under one category, no search: where the
 * look picker sends a member whose own scenes hold none of that category
 * (Ivan, 2026-11-13: the picker "must always have all the gallery's
 * categories"), so the chip leads somewhere instead of to a blank list.
 */
export const openGalleryCategory = (category: TPlusCategory) => {
  bindAccount();
  publish({
    ...navigation,
    place: 'visualizers',
    page: { kind: 'browse' },
    filters: { ...opened(navigation.filters), category, text: '' },
  });
};

/**
 * How far down each page was scrolled, by page, so Back lands where the
 * member left the gallery rather than at its top.
 */
const scrolled = new Map<string, number>();

export const rememberGalleryScroll = (key: string, top: number) => {
  scrolled.set(key, top);
};

export const galleryScrollOf = (key: string) => scrolled.get(key) ?? 0;

export const setBrowseFilters = (filters: IBrowseFilters) => {
  if (filters !== navigation.filters) {
    publish({ ...navigation, filters });
  }
};

/**
 * Back is the gallery, in one press, from any page — scene, maker, the next
 * scene and the one after. It used to walk back through every page opened,
 * which after a few arrows and a maker or two meant pressing it over and
 * over to get anywhere (Ivan: "tiene que ir al root siempre de una sola
 * vez"). The gallery reopens where it was scrolled to.
 */
export const goBackInGallery = () => {
  publish({ ...navigation, page: { kind: 'browse' } });
};

/** For tests: a clean module between runs. */
export const resetPlusNavigation = () => {
  stopAccount();
  stopAccount = () => {};
  owner = getAccountSnapshot().identity?.id;
  signInsSeen = getAccountSignIns();
  removeStored(PLACE_KEY);
  removeStored(FRONT_SHOWN_KEY);
  navigation = INITIAL;
  listeners.clear();
  scrolled.clear();
};
