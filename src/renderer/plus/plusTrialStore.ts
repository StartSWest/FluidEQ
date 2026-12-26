/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import { PLUS_TERMS_VERSION } from 'common/plusTerms';
import type { TNewsMailPlace } from 'common/plusNews';
import type { ISaleFrom } from 'common/storeSteps';
import type {
  ITrialState,
  TTrialDismissal,
  TTrialExitReason,
  TTrialStartResult,
} from 'common/plusTrial';

/**
 * The week of Plus with no card, as the window sees it: main reads the
 * server and starts it (`main/account/trialService.ts`); this mirrors the
 * state main sends and passes the window's presses back, as
 * `plusSubscriptionStore.ts` does for Plus. Nothing here reaches the network,
 * and nothing here decides who may have a trial.
 */

let state: ITrialState | undefined;
let started = false;
let stopListening: (() => void) | undefined;
const listeners = new Set<() => void>();

const bridge = () => window.electron?.ipcRenderer;

const publish = (next: ITrialState) => {
  state = next;
  listeners.forEach((listener) => listener());
};

/** Asks main once and listens for good; a change before the answer wins. */
const start = () => {
  if (started) {
    return;
  }
  started = true;
  const api = bridge();
  let changed = false;
  stopListening = api?.onPlusTrialChanged?.((next) => {
    changed = true;
    publish(next);
  });
  api
    ?.getPlusTrialState?.()
    .then((first) => {
      if (!changed) {
        publish(first);
      }
      return undefined;
    })
    .catch(() => undefined);
};

const subscribe = (listener: () => void) => {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => state;

/** Undefined until main has answered. */
export const usePlusTrial = (): ITrialState | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);

/**
 * Starts the week, under the terms revision this window shows beside the
 * button: main refuses any other (`terms-changed`), so the agreement
 * recorded is the one that was on screen. `from`: where it was pressed
 * (`saleFrom.tsx`).
 */
export const startPlusTrial = (
  locale: string,
  from?: ISaleFrom,
): Promise<TTrialStartResult> =>
  bridge()?.startPlusTrial?.(locale, PLUS_TERMS_VERSION, from) ??
  Promise.resolve('failed');

/** Puts away the reminder, the end, or the news of Plus. */
export const dismissPlusTrial = (what: TTrialDismissal): Promise<void> =>
  bridge()?.dismissPlusTrial?.(what) ?? Promise.resolve();

/** The one-tap "what kept you from Plus?": whether it was kept. */
export const reportPlusTrialExit = (
  reason: TTrialExitReason,
): Promise<boolean> =>
  bridge()?.reportPlusTrialExit?.(reason) ?? Promise.resolve(false);

/** Emails of what is new in Plus, yes or no: whether the server kept it. */
export const setPlusNewsMail = (
  on: boolean,
  locale: string,
  place: TNewsMailPlace,
): Promise<boolean> =>
  bridge()?.setPlusNewsMail?.(on, locale, place) ?? Promise.resolve(false);

/**
 * How many of the Scenes page's "Your free week has ended" cards are up, so
 * the notice that says the same on every other tab stands down for it.
 */
let endedCards = 0;
const endedCardListeners = new Set<() => void>();

const changeEndedCards = (by: 1 | -1) => {
  endedCards += by;
  endedCardListeners.forEach((listener) => listener());
};

export const holdTrialEndedCard = () => {
  changeEndedCards(1);
  return () => changeEndedCards(-1);
};

const subscribeEndedCards = (listener: () => void) => {
  endedCardListeners.add(listener);
  return () => {
    endedCardListeners.delete(listener);
  };
};

const endedCardUp = () => endedCards > 0;

export const useTrialEndedCardUp = (): boolean =>
  useSyncExternalStore(subscribeEndedCards, endedCardUp, endedCardUp);

/** For tests: a clean module between runs. */
export const resetPlusTrialStore = () => {
  stopListening?.();
  stopListening = undefined;
  state = undefined;
  started = false;
  endedCards = 0;
  endedCardListeners.clear();
  listeners.clear();
};
