/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import {
  mayPlayAnything,
  mayPlayLook,
  type ISceneStore,
  type TBuyOutcome,
  type TCheckoutOutcome,
  type TStarterOutcome,
  type TStoreFailure,
  type TSuspensionRefundOutcome,
} from 'common/sceneStore';
import type { ISaleFrom } from 'common/storeSteps';
import { getAccountSnapshot, subscribeAccount } from '../account/accountStore';
import {
  getMemberSceneListing,
  subscribeMemberScenes,
} from '../utils/memberScenes';
import {
  getEntitlementSnapshot,
  subscribeEntitlement,
} from '../account/entitlementStore';

/**
 * The account's credits and the scenes it owns, as the window sees them.
 *
 * Main holds the answer (`plus/sceneOwnership.ts`) and pushes every change;
 * this asks it again when somebody is back at the window — focus, the page
 * shown again, the account changing — never on a clock. A pack paid for in
 * the browser arrives by itself: main hears the server's word that the
 * credits moved (`plus/creditsPush.ts`) and pushes the new store here, and
 * coming back to the window still asks, for a server that has not said.
 */

interface ISceneStoreState {
  owner: string;
  store?: ISceneStore;
  loading: boolean;
  error?: TStoreFailure;
}

const ownerNow = () => {
  const account = getAccountSnapshot();
  return account.status === 'signed-in' ? (account.identity?.id ?? '') : '';
};

let state: ISceneStoreState = { owner: '', loading: true };
let pending: Promise<void> | undefined;
const listeners = new Set<() => void>();
const bridge = () => window.electron?.ipcRenderer;
const notify = () => listeners.forEach((listener) => listener());
const publish = (next: Partial<ISceneStoreState>) => {
  state = { ...state, ...next };
  notify();
};

/** A different account is a different store: nothing of the last one shows. */
const bindAccount = () => {
  const owner = ownerNow();
  if (state.owner !== owner) {
    pending = undefined;
    state = { owner, loading: owner !== '' };
    notify();
  }
};

/** Main's answer, kept only while it is still this account's. */
const adoptStore = (owner: string, store: ISceneStore) => {
  if (ownerNow() === owner && state.owner === owner) {
    publish({ store, loading: false, error: undefined });
  }
};

export const refreshSceneStore = (): Promise<void> => {
  bindAccount();
  const { owner } = state;
  if (!owner) {
    return Promise.resolve();
  }
  if (pending) {
    return pending;
  }
  const run = async () => {
    const outcome = (await bridge()?.getSceneStore?.()) ?? {
      ok: false as const,
      reason: 'unavailable' as const,
    };
    if (ownerNow() !== owner || state.owner !== owner) {
      return;
    }
    if (outcome.ok) {
      adoptStore(owner, outcome.store);
    } else {
      publish({
        loading: false,
        error: outcome.reason,
        ...(outcome.known ? { store: outcome.known } : {}),
      });
    }
  };
  const request = run()
    .catch(() => {
      if (state.owner === owner) {
        publish({ loading: false, error: 'offline' });
      }
    })
    .finally(() => {
      if (pending === request) {
        pending = undefined;
      }
    });
  pending = request;
  return request;
};

export const buyScene = async (
  authorId: string,
  sceneId: string,
): Promise<TBuyOutcome> => {
  bindAccount();
  const { owner } = state;
  const outcome: TBuyOutcome = (await bridge()
    ?.buyScene?.(authorId, sceneId)
    .catch(() => undefined)) ?? { ok: false, reason: 'offline' };
  if (outcome.ok) {
    adoptStore(owner, outcome.store);
  }
  return outcome;
};

const starterClaims = new Set<() => void>();

/**
 * The starter credits claimed in this window, once per claim that the server
 * took, after the store that holds them: the coin celebration's other way in
 * (`CoinCelebration`), beside main's word that a payment arrived. Claimed
 * from the welcome, the Scenes card or Get credits alike, since all three
 * claim here.
 */
export const onStarterCreditsClaimed = (listener: () => void) => {
  starterClaims.add(listener);
  return () => {
    starterClaims.delete(listener);
  };
};

export const claimStarterCredits = async (): Promise<TStarterOutcome> => {
  bindAccount();
  const { owner } = state;
  const outcome: TStarterOutcome = (await bridge()
    ?.claimStarterCredits?.()
    .catch(() => undefined)) ?? { ok: false, reason: 'offline' };
  if (outcome.ok) {
    adoptStore(owner, outcome.store);
    starterClaims.forEach((listener) => listener());
  }
  return outcome;
};

/** A suspended account's refund asked for; the store comes back with the ask in it. */
export const requestSuspensionRefund =
  async (): Promise<TSuspensionRefundOutcome> => {
    bindAccount();
    const { owner } = state;
    const outcome: TSuspensionRefundOutcome = (await bridge()
      ?.requestSuspensionRefund?.()
      .catch(() => undefined)) ?? { ok: false, reason: 'offline' };
    if (outcome.ok) {
      adoptStore(owner, outcome.store);
    }
    return outcome;
  };

/**
 * Notices read: gone from this window at once, and from every computer once
 * the server hears it (main tells the window the store without them).
 */
export const dismissMemberNotices = async (ids: number[]): Promise<void> => {
  if (ids.length === 0) {
    return;
  }
  await bridge()
    ?.dismissMemberNotices?.(ids)
    .catch(() => undefined);
};

/**
 * Opens Stripe's page in the browser, in the window's language. The credits
 * arrive by themselves once the payment lands, the window in front or not;
 * the return page's "Back to FluidEQ" and the window's next focus ask too.
 * `from`: where it was pressed (`saleFrom.tsx`).
 */
export const checkoutCreditPack = async (
  packId: string,
  locale: string,
  from?: ISaleFrom,
): Promise<TCheckoutOutcome> =>
  (await bridge()
    ?.checkoutCreditPack?.(packId, locale, from)
    .catch(() => undefined)) ?? { ok: false, reason: 'offline' };

/**
 * How many credits a pack's payment brought, at the moment main sees it
 * confirmed: once per purchase, never for a refresh or at launch
 * (`sceneOwnership.onCreditsArrived`).
 */
export const onCreditsArrived = (
  listener: (credits: number) => void,
): (() => void) => bridge()?.onCreditsArrived?.(listener) ?? (() => {});

/** How a pack's payment ended, once its return page has opened FluidEQ. */
export const onCheckoutReturned = (
  listener: (ended: 'paid' | 'cancelled') => void,
): (() => void) => bridge()?.onCheckoutReturned?.(listener) ?? (() => {});

let stop = () => {};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (listeners.size === 1) {
    const refresh = () => {
      refreshSceneStore().catch(() => undefined);
    };
    const visible = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };
    const stopAccount = subscribeAccount(refresh);
    const stopPushes =
      bridge()?.onSceneStoreChanged?.((store) => {
        bindAccount();
        if (store) {
          adoptStore(state.owner, store);
        }
      }) ?? (() => {});
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', visible);
    stop = () => {
      stopAccount();
      stopPushes();
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', visible);
    };
    refresh();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop();
    }
  };
};

const snapshot = () => state;

export const useSceneStore = (): ISceneStoreState =>
  useSyncExternalStore(subscribe, snapshot, snapshot);

const NO_HELPERS: readonly string[] = [];
// The list is the server's for everybody, so whichever account's answer is
// held says it.
const helpersNow = () => state.store?.fluideqHelpers ?? NO_HELPERS;

/** FluidEQ's helper accounts (premium 0121), whose scenes are FluidEQ's own. */
export const useFluidEqHelpers = (): readonly string[] =>
  useSyncExternalStore(subscribe, helpersNow, helpersNow);

/**
 * Plus asked of the entitlement store, which every caller here already
 * subscribes to through `useSyncExternalStore` below.
 */
const plusNow = () => getEntitlementSnapshot().state !== 'none';

const subscribeBoth = (listener: () => void) => {
  const stopStore = subscribe(listener);
  const stopPlus = subscribeEntitlement(listener);
  return () => {
    stopStore();
    stopPlus();
  };
};

/**
 * Whether this account may play the look: its maker's own, bought, or — until
 * the cutover ends Plus — any while Plus lasts. Main decides the same from
 * the same answer (`sceneOwnership.ts`); this only draws it.
 */
export const ownsLookNow = (lookId: string): boolean => {
  const owner = ownerNow();
  return mayPlayLook({
    lookId,
    accountId: owner || undefined,
    plus: plusNow(),
    store: state.owner === owner ? state.store : undefined,
  });
};

export const useOwnsLook = (lookId: string): boolean =>
  useSyncExternalStore(
    subscribeBoth,
    () => ownsLookNow(lookId),
    () => ownsLookNow(lookId),
  );

/**
 * Whether the look is this account's for good — its own, or got with a
 * credit — whatever Plus does: the same rule with Plus left out. A scene that
 * plays only through Plus stops when Plus ends, so it never says "Yours for
 * good" and wears the Plus mark instead (Ivan's pick, 2026-11-28: owned
 * wins).
 */
export const keepsLookNow = (lookId: string): boolean => {
  const owner = ownerNow();
  return mayPlayLook({
    lookId,
    accountId: owner || undefined,
    plus: false,
    store: state.owner === owner ? state.store : undefined,
  });
};

export const useKeepsLook = (lookId: string): boolean =>
  useSyncExternalStore(
    subscribe,
    () => keepsLookNow(lookId),
    () => keepsLookNow(lookId),
  );

const subscribeLamps = (listener: () => void) => {
  const stopBoth = subscribeBoth(listener);
  const stopScenes = subscribeMemberScenes(listener);
  return () => {
    stopBoth();
    stopScenes();
  };
};

/** Main's gate decides from the same rule and the same looks (`memberServices.ts`). */
const ownsAnythingNow = () => {
  const owner = ownerNow();
  const { scenes, locked } = getMemberSceneListing();
  return mayPlayAnything({
    accountId: owner || undefined,
    plus: plusNow(),
    store: state.owner === owner ? state.store : undefined,
    held: [...scenes, ...locked].map((scene) => scene.lookId),
  });
};

/**
 * Any scene playable here — one bought or free, or one of the account's own
 * in its looks, published, waiting for review or never sent: what the lamps ask.
 */
export const useOwnsAnything = (): boolean =>
  useSyncExternalStore(subscribeLamps, ownsAnythingNow, ownsAnythingNow);

/** For tests: a clean module between runs. */
export const resetSceneStore = () => {
  stop();
  stop = () => {};
  listeners.clear();
  pending = undefined;
  state = { owner: '', loading: true };
};
