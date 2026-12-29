/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { withLikes, type ILookLikes } from '../../common/lookLikes';
import type { ILookPack } from '../../common/lookPack';
import {
  lookKey,
  type ILookListing,
  type ILookStore,
  type TLookStoreFailure,
} from '../../common/lookStore';
import { DEFAULT_THEME } from './defaultThemeKeys';
import { meetNewLooks, standLooks } from './lookStandings';

/**
 * The Store's looks as the window knows them (`main/plus/lookStore.ts`): the
 * listing, the packs this account has, ready to draw, and whether the
 * server has answered yet. Asked once, and kept current by main's word on
 * every change (a buy, another account, a new version).
 */

export interface ILookStoreState {
  /** False until main has said what it knows, so nothing is drawn as missing. */
  known: boolean;
  listing: ILookListing[];
  packs: ILookPack[];
  /** The account's looks a newer FluidEQ draws (`ILookStore.newer`). */
  newer: string[];
  /** Whether the account has Plus now (`ILookStore.plusMember`). */
  plusMember: boolean;
  failure?: TLookStoreFailure;
}

const EMPTY: ILookStoreState = {
  known: false,
  listing: [],
  packs: [],
  newer: [],
  plusMember: false,
};
const bridge = () => window.electron?.ipcRenderer;

let state: ILookStoreState = EMPTY;
let started = false;
const listeners = new Set<() => void>();

/**
 * The looks that come with the app (`main/plus/bundledLooks.ts`): every
 * account's and nobody's, drawn signed out, without Plus and offline. They
 * are among `packs` whatever the Store answers; one the Store also gives
 * this account is drawn in the newer of the two (`newest`).
 */
let bundled: readonly ILookPack[] = [];
/** Which of them is the default theme, when it is not the one the app came with. */
let baseDefault: string | undefined;

/**
 * An update of FluidEQ may bring a newer edition of its default theme than the
 * Store has been given. The Store's stood over it whichever was newer, so
 * everybody with an account went on in the old one (Ivan, 2026-12-25: "y el
 * tema default dude?").
 */
const newest = (pack: ILookPack): ILookPack =>
  bundled.find(({ id, version }) => id === pack.id && version > pack.version) ??
  pack;

const withBundled = (packs: ILookPack[]): ILookPack[] => [
  ...packs.map(newest),
  ...bundled.filter(({ id }) => !packs.some((pack) => pack.id === id)),
];

/**
 * The account's packs as main sent them, by look and version. Each crosses
 * once: main is told which are here, and sends the others (`ILookStore.here`).
 */
let held = new Map<string, ILookPack>();

const holding = ({ packs, here }: ILookStore): ILookPack[] => {
  const came = new Map(packs.map((pack) => [lookKey(pack), pack]));
  if (!here) {
    held = came;
    return packs;
  }
  held = new Map(
    here.flatMap((key) => {
      const pack = came.get(key) ?? held.get(key);
      return pack ? [[key, pack] as const] : [];
    }),
  );
  return [...held.values()];
};

const set = (next: ILookStoreState) => {
  state = { ...next, packs: withBundled(next.packs) };
  listeners.forEach((listener) => listener());
};

/** Whether a look comes with the app: it is never lost with an account or Plus. */
export const isBundledLook = (id: string): boolean =>
  bundled.some((pack) => pack.id === id);

/** Whether the app's own looks have been read (`watchLookStore` hears when they are). */
let bundledKnown = false;
export const areBundledLooksKnown = (): boolean => bundledKnown;

const askBundled = async () => {
  const api = bridge();
  try {
    bundled = api?.getBundledLooks ? await api.getBundledLooks() : [];
  } catch {
    bundled = [];
  }
  bundledKnown = true;
  set(state);
};

let bundledAsked: Promise<void> | undefined;
/** Asks main for everybody's looks, once a window: settled when they are known. */
export const learnBundledLooks = (): Promise<void> => {
  bundledAsked ??= askBundled();
  return bundledAsked;
};

let isDefaultAsked = false;
/** Whether main has said which look the default theme is (`learnDefaultTheme`). */
export const isDefaultThemeKnown = (): boolean => isDefaultAsked;

const askDefaultTheme = async () => {
  try {
    // The account's answer may have come first, and is the newer of the two.
    baseDefault ??= (await bridge()?.getDefaultLookId?.()) ?? undefined;
  } catch {
    // Not said: the app's own is the default, as it is with none brought.
  }
  isDefaultAsked = true;
  set(state);
};

let defaultAsked: Promise<void> | undefined;
/** Asks main which of everybody's looks is the default theme (`defaultTheme.ts`), once a window. */
export const learnDefaultTheme = (): Promise<void> => {
  defaultAsked ??= askDefaultTheme();
  return defaultAsked;
};

const adopt = (store: ILookStore) => {
  const packs = holding(store);
  // The default theme the account brought is everybody's from here on, as
  // main keeps it (`defaultLook.ts`): signing out does not take it off.
  const standing = packs.find((pack) =>
    store.listing.some(({ id, isDefault }) => isDefault && id === pack.id),
  );
  if (standing) {
    baseDefault = standing.id;
    bundled = [
      newest(standing),
      ...bundled.filter(({ id }) => id !== standing.id),
    ];
  }
  if (state.known) {
    meetNewLooks(store.listing);
  } else {
    standLooks(store.listing);
  }
  set({
    known: true,
    listing: store.listing,
    packs,
    newer: store.newer,
    plusMember: store.plusMember,
  });
};

/** Counts the accounts main has spoken for: another signed in, another number. */
let account = 0;

/**
 * Asks main, which answers from the copy it keeps while that is not too old:
 * for the Store on the screen (`isInStore`), sooner than for anything else.
 */
export const refreshLookStore = async (isInStore = false): Promise<void> => {
  const askedFor = account;
  const api = bridge();
  if (!api?.getLookStore) {
    set({
      known: true,
      listing: [],
      packs: [],
      newer: [],
      plusMember: false,
      failure: 'unavailable',
    });
    return;
  }
  const outcome = await api.getLookStore([...held.keys()], isInStore);
  if (askedFor !== account) {
    // Asked for the account before this one, and refused when it left: shown,
    // it was the new account's shelves failing to load.
    return;
  }
  if (outcome.ok) {
    adopt(outcome.store);
  } else {
    set({ ...state, known: true, failure: outcome.reason });
  }
};

let asking: { isInStore: boolean; answer: Promise<void> } | undefined;

/**
 * One question at a time, but for the shelves opening over one that would take
 * an older listing: main makes one question of both to the server.
 */
const askOnce = (isInStore = false): Promise<void> => {
  if (asking && (asking.isInStore || !isInStore)) {
    return asking.answer;
  }
  const askedFor = account;
  const answer = refreshLookStore(isInStore)
    .catch(() => {
      if (askedFor === account) {
        set({ ...state, known: true, failure: 'server' });
      }
    })
    .finally(() => {
      if (asking?.answer === answer) {
        asking = undefined;
      }
    });
  asking = { isInStore, answer };
  return answer;
};

/**
 * What main pushes: the account's looks, or nothing known for the account
 * that is now signed in. Nothing known is not an empty Store: it was drawn
 * as one, so somebody just signed in saw every shelf say the looks were "on
 * their way" and Featured without a single look row until main's answer
 * came (Ivan, 2026-12-16: "urgen bug when new users enters ... it was
 * becasue they were loading"). It is the Store loading again, and the
 * window asks for itself, so a question main lost still ends in the looks
 * or in a failure the Store can show.
 */
const adoptPushed = (store: ILookStore | null) => {
  if (store) {
    // Main says a change before it has read the files it is about: until the
    // window has every one, a look it wears would be taken for lost. The
    // answer it is waiting for brings them.
    store.packs.forEach((pack) => held.set(lookKey(pack), pack));
    if (store.here?.every((key) => held.has(key)) ?? true) {
      adopt(store);
    } else {
      askOnce();
    }
    return;
  }
  account += 1;
  asking = undefined;
  held = new Map();
  set(EMPTY);
  askOnce();
};

const start = () => {
  if (started) {
    return;
  }
  started = true;
  bridge()?.onLookStoreChanged?.(adoptPushed);
  learnBundledLooks().catch(() => undefined);
  askOnce();
};

/**
 * The Store's shelves opening. The listing used to be asked once in the
 * window's life, so a look put on sale while FluidEQ was open stayed
 * unlisted until a restart: every shelf said "on their way" over a server
 * that was selling seventeen. What is already listed stays drawn while the
 * answer comes.
 */
export const openLookStore = (): void => {
  standLooks(state.listing);
  askOnce(true);
};

/**
 * While the Store is open, it asks again each time the window comes back to
 * the front (Ivan, 2026-12-15: "I choose cathedral to enter now and still
 * saying enters in plus on jan 13"). It asked only on opening, so a look set
 * in Fluid Admin, or bought on another computer, kept its old terms in a
 * Store left open behind it until it was closed and opened again. Main asks
 * the server only when its copy is too old for the Store (`LOOKS_IN_STORE_MS`).
 * Returns what stops it.
 */
export const askWhenWindowReturns = (): (() => void) => {
  const onFocus = () => askOnce(true);
  const onVisible = () => {
    if (document.visibilityState === 'visible') {
      askOnce(true);
    }
  };
  window.addEventListener('focus', onFocus);
  document.addEventListener('visibilitychange', onVisible);
  return () => {
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisible);
  };
};

const subscribe = (listener: () => void) => {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useLookStore = (): ILookStoreState =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY,
  );

/**
 * Whether the listing has been read and the server answered: before it, or
 * while it cannot be reached, a pack missing from the list is not gone.
 */
export const isLookStoreSettled = (): boolean =>
  state.known && state.failure === undefined;

/**
 * THE LOOKS THE WINDOW WAS LEFT WEARING, from the files on this computer
 * (`looksAtHand.ts`). They came with the Store's answer, which waits for the
 * server: the window opened in FluidEQ's own look and changed into its theme
 * when the answer came, and with no connection it never did (Ivan, 2026-12-23:
 * "it can't load the default first and then put the other one, load straight
 * away whatever theme it is").
 *
 * `known` stays false: what the Store lists is still to come, so its shelves
 * go on loading, and no look is taken for gone by not being among these.
 */
export const bringKeptLooks = async (
  packIds: readonly string[],
): Promise<void> => {
  const askedFor = account;
  const kept = (await bridge()?.getKeptLooks?.([...packIds])) ?? [];
  // The server's own answer may be here already, or another account.
  if (askedFor === account && !isLookStoreSettled()) {
    held = new Map(kept.map((pack) => [lookKey(pack), pack]));
    set({ ...state, packs: kept });
  }
};

/** A look as the Store's listing last had it, or none listed. */
export const listedLook = (id: string): ILookListing | undefined =>
  state.listing.find((look) => look.id === id);

/**
 * One look's likes, as a heart is pressed and as the server answers. The packs
 * stay the very same ones: nothing the window wears is drawn again for a like.
 */
export const showLookLikes = (id: string, likes: ILookLikes): void => {
  state = {
    ...state,
    listing: state.listing.map((look) =>
      look.id === id && look.likes !== undefined
        ? withLikes(look, likes)
        : look,
    ),
  };
  listeners.forEach((listener) => listener());
};

/** Whether the account has Plus, as main last said. */
export const isLookStorePlusMember = (): boolean => state.plusMember;

/** The account's looks this app is too old to draw, by id. */
export const newerLooks = (): readonly string[] => state.newer;

/** Every pack this account has, for the drawers that list them. */
export const ownedLookPacks = (): readonly ILookPack[] => state.packs;

/**
 * The theme FluidEQ opens wearing: the one Fluid Admin chose, once its file
 * is here, the one this computer was last told, or the app's own.
 */
export const defaultThemeId = (): string => baseDefault ?? DEFAULT_THEME;

/** The packs this account has, by id, for the drawers. */
export const ownedLookPack = (id: string | undefined): ILookPack | undefined =>
  id === undefined ? undefined : state.packs.find((pack) => pack.id === id);

let requestedLook: string | undefined;
const requestListeners = new Set<() => void>();

/**
 * Asks the Store to open a look's page (its notice's "See it"). Held until
 * the Store shows it, which may mount only after the tab opens.
 */
export const requestLookPage = (id: string) => {
  requestedLook = id;
  requestListeners.forEach((listener) => listener());
};

/** The Store showed the asked-for page. */
export const clearLookPageRequest = () => {
  requestedLook = undefined;
  requestListeners.forEach((listener) => listener());
};

const watchRequests = (listener: () => void) => {
  requestListeners.add(listener);
  return () => {
    requestListeners.delete(listener);
  };
};

/** The look whose page somebody asked for, until the Store shows it. */
export const useRequestedLook = (): string | undefined =>
  useSyncExternalStore(watchRequests, () => requestedLook);

/**
 * Every press on the Store's rail, counted. A look's page belongs to the
 * visit it was opened in: the next press on the rail, on another place or on
 * the same one, is a new visit and shows that place's shelf. The page used
 * to be the shelves' own state and outlived the press, so choosing Knobs
 * from a slider's page left the slider's page up (Ivan, 2026-12-13: "when
 * switching to another menu item it needs to go there").
 */
let railVisit = 0;
const visitListeners = new Set<() => void>();

export const noteStoreRailPress = () => {
  standLooks(state.listing);
  railVisit += 1;
  visitListeners.forEach((listener) => listener());
};

const watchVisits = (listener: () => void) => {
  visitListeners.add(listener);
  return () => {
    visitListeners.delete(listener);
  };
};

export const useStoreRailVisit = (): number =>
  useSyncExternalStore(
    watchVisits,
    () => railVisit,
    () => 0,
  );

/** Starts listening without a component, for the drawers that wear a pack from the first frame. */
export const watchLookStore = (listener: () => void): (() => void) =>
  subscribe(listener);
