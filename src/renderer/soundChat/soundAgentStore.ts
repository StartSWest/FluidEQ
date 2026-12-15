/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import {
  newerSoundAgentActivity,
  readSoundAgentActivity,
  readSoundAgentChange,
  withSoundAgentChange,
  type ISoundAgentActivity,
} from '../../common/soundChat/soundAgentActivity';
import {
  readAgentProviderStates,
  type TAgentProviderId,
  type TAgentProviderStates,
} from '../../common/soundChat/agentProviders';

/**
 * What the member's own AI is doing through FluidEQ's sound tools, as the
 * window holds it: main pushes each change as it happens
 * (`main/soundChat/soundAgentLog.ts`), and the whole of it is read once when
 * the first reader comes, so a pane opened halfway through a tuning shows
 * everything from the start. Nothing here asks main twice.
 */

const EMPTY: ISoundAgentActivity = { rev: 0, steps: [] };

let activity = EMPTY;
const listeners = new Set<() => void>();
let stopListening: (() => void) | undefined;

const tell = () => listeners.forEach((listener) => listener());

const bridge = () => window.electron?.ipcRenderer;

const start = () => {
  const ipc = bridge();
  if (!ipc?.onSoundAgentActivity || !ipc.getSoundAgentActivity) {
    return;
  }
  // Listening first and reading after: a change pushed while the read is
  // on its way is in the read already, and `newerSoundAgentActivity` keeps
  // whichever of the two is newer.
  stopListening = ipc.onSoundAgentActivity((raw) => {
    const change = readSoundAgentChange(raw);
    if (!change) {
      return;
    }
    const next = withSoundAgentChange(activity, change);
    if (next !== activity) {
      activity = next;
      tell();
    }
  });
  ipc
    .getSoundAgentActivity()
    .then((raw) => {
      const read = readSoundAgentActivity(raw);
      const next = read ? newerSoundAgentActivity(activity, read) : activity;
      if (next !== activity) {
        activity = next;
        tell();
      }
      return undefined;
    })
    .catch(() => undefined);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  if (listeners.size === 1) {
    start();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopListening?.();
      stopListening = undefined;
      // Read whole again by the next reader: nothing pushed meanwhile was
      // heard here.
      activity = EMPTY;
    }
  };
};

const snapshot = () => activity;

export const useSoundAgentActivity = (): ISoundAgentActivity =>
  useSyncExternalStore(subscribe, snapshot);

/*
 * Where FluidEQ stands in each AI assistant on the computer, for the card's
 * list: read once by the first reader, then each change as main pushes it.
 */

let providers: TAgentProviderStates | undefined;
const providerListeners = new Set<() => void>();
let stopProviders: (() => void) | undefined;

const tellProviders = (next: TAgentProviderStates) => {
  providers = next;
  providerListeners.forEach((listener) => listener());
};

const subscribeProviders = (listener: () => void) => {
  providerListeners.add(listener);
  if (providerListeners.size === 1) {
    const ipc = bridge();
    // Listening first: main answers the read in order with what it pushes,
    // so the read, when it comes, holds every push before it.
    stopProviders = ipc?.onSoundAgentProviders?.((raw) => {
      tellProviders(readAgentProviderStates(raw));
    });
    ipc
      ?.getSoundAgentProviders?.()
      .then((raw) => {
        if (raw) {
          tellProviders(readAgentProviderStates(raw));
        }
        return undefined;
      })
      .catch(() => undefined);
  }
  return () => {
    providerListeners.delete(listener);
    if (providerListeners.size === 0) {
      stopProviders?.();
      stopProviders = undefined;
      providers = undefined;
    }
  };
};

/** Undefined until main has answered. */
export const useSoundAgentProviders = (): TAgentProviderStates | undefined =>
  useSyncExternalStore(subscribeProviders, () => providers);

export const retrySoundAgentProvider = (id: TAgentProviderId) =>
  bridge()?.retrySoundAgentProvider?.(id) ?? Promise.resolve();

/** FluidEQ's entry written over one changed by hand. */
export const updateSoundAgentProvider = (id: TAgentProviderId) =>
  bridge()?.updateSoundAgentProvider?.(id) ?? Promise.resolve();

/** Whether the assistant was started on a new conversation. */
export const openSoundAgentProvider = (id: TAgentProviderId) =>
  bridge()?.openSoundAgentProvider?.(id) ?? Promise.resolve(false);

/*
 * Whether "Use your own AI" is on, for the places that offer "Copy for your
 * AI" beside Tune with AI: read from main by the first reader, and told by
 * the card as its switch moves (`noteSoundAgentDoor`). Kept once known, so a
 * page that comes back does not draw a frame without it.
 */

let doorOpen: boolean | undefined;
const doorListeners = new Set<() => void>();

export const noteSoundAgentDoor = (door: { open: boolean } | undefined) => {
  if (door && door.open !== doorOpen) {
    doorOpen = door.open;
    doorListeners.forEach((listener) => listener());
  }
};

const subscribeDoor = (listener: () => void) => {
  doorListeners.add(listener);
  if (doorOpen === undefined) {
    bridge()
      ?.getSoundAgentDoor?.()
      .then(noteSoundAgentDoor)
      .catch(() => undefined);
  }
  return () => {
    doorListeners.delete(listener);
  };
};

export const useSoundAgentDoorOpen = (): boolean =>
  useSyncExternalStore(subscribeDoor, () => doorOpen === true);
