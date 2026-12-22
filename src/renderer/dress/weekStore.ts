/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  forgetWeekOutfit,
  readWeekOutfit,
  writeWeekOutfit,
  type IWeekKept,
  type IWeekOutfit,
} from './weekOutfit';

/**
 * The week kept on this computer, for the account signed in: the outfit from
 * the window's storage and its picture from main. Read when an account is
 * known, and again when a new picture is kept.
 */
let account: string | undefined;
let kept: IWeekKept | undefined;
/** Whether this account's week has been read: before it, none is not an answer. */
let isKnown = false;
const listeners = new Set<() => void>();

const bridge = () => window.electron?.ipcRenderer;
const set = (next: IWeekKept | undefined) => {
  kept = next;
  // With nobody signed in there is no week to know of: the account that
  // arrives next has not been read yet.
  isKnown = account !== undefined;
  listeners.forEach((listener) => listener());
};

export const loadWeek = async (next: string | undefined): Promise<void> => {
  account = next;
  isKnown = false;
  const outfit = next === undefined ? undefined : readWeekOutfit(next);
  if (next === undefined || !outfit) {
    set(undefined);
    return;
  }
  const picture = (await bridge()?.readWeekWindow?.(next)) ?? false;
  // Another account signed in while main was reading: its own answer wins.
  if (account === next) {
    set(picture ? { outfit, picture } : undefined);
  }
};

/** Keeps the window as it is dressed now, with its picture. */
export const keepWeek = async (outfit: IWeekOutfit): Promise<boolean> => {
  const done = (await bridge()?.keepWeekWindow?.(outfit.account)) ?? false;
  if (done) {
    writeWeekOutfit(outfit);
    await loadWeek(outfit.account);
  }
  return done;
};

/** The answer was yes: the window goes back on once the account has Plus. */
export const wantWeekBack = () => {
  if (kept && !kept.outfit.isWanted) {
    const outfit: IWeekOutfit = { ...kept.outfit, isWanted: true };
    writeWeekOutfit(outfit);
    set({ ...kept, outfit });
  }
};

/** Lets the week go, outfit and picture. */
export const dropWeek = () => {
  forgetWeekOutfit();
  set(undefined);
  bridge()
    ?.dropWeekWindow?.()
    .catch(() => undefined);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const snapshot = () => kept;

export const useWeekKept = (): IWeekKept | undefined =>
  useSyncExternalStore(subscribe, snapshot, snapshot);

const knownSnapshot = () => isKnown;

export const useWeekKnown = (): boolean =>
  useSyncExternalStore(subscribe, knownSnapshot, knownSnapshot);

/** Whether the question at the week's end was asked for again, by its key. */
let isAsked = false;

export const askWeekOver = (asked: boolean) => {
  isAsked = asked;
  listeners.forEach((listener) => listener());
};

const askedSnapshot = () => isAsked;

export const useWeekOverAsked = (): boolean =>
  useSyncExternalStore(subscribe, askedSnapshot, askedSnapshot);
