/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useSyncExternalStore } from 'react';
import {
  NEUTRAL_RESPONSE,
  RESPONSE_KEYS,
  RESPONSE_LIMITS,
  type ISceneResponse,
} from 'common/sceneResponse';
import { readStored, removeStored, writeStored } from './graphStorage';

/**
 * How a Plus visualizer on the graph answers the music, as the listener set
 * it: how strongly and from what level it reacts, how quickly it rises and
 * how long it glows, per visualizer, over the values it came with. It held
 * the last two alone until Ivan asked for every option a scene has in the
 * View menu (2026-12-10).
 *
 * A value the listener has not moved is not stored, so a visualizer whose
 * author retunes it in a new version brings the new timing with it; only
 * what was actually changed stays put. Kept on this computer, by look id, for
 * every version of that visualizer.
 */

export type TListenerResponseKey = keyof ISceneResponse;

export const LISTENER_RESPONSE_KEYS: readonly TListenerResponseKey[] =
  RESPONSE_KEYS;

export type TListenerResponse = Readonly<
  Partial<Pick<ISceneResponse, TListenerResponseKey>>
>;

const STORAGE_KEY = 'fluideq.sceneResponse';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const clampTo = (key: TListenerResponseKey, value: number) => {
  const [min, max] = RESPONSE_LIMITS[key];
  const held = Math.min(max, Math.max(min, value));
  // The two times in whole milliseconds, the two amounts in thousandths.
  return key === 'attack' || key === 'release'
    ? Math.round(held)
    : Math.round(held * 1000) / 1000;
};

/** A stored entry, or undefined when nothing of it is usable. */
const readEntry = (raw: unknown): TListenerResponse | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const entry: Partial<Pick<ISceneResponse, TListenerResponseKey>> = {};
  LISTENER_RESPONSE_KEYS.forEach((key) => {
    const value = raw[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      entry[key] = clampTo(key, value);
    }
  });
  return Object.keys(entry).length > 0 ? entry : undefined;
};

const readChoices = (): Map<string, TListenerResponse> => {
  const choices = new Map<string, TListenerResponse>();
  const stored = readStored(STORAGE_KEY);
  if (stored === null) {
    return choices;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    // A damaged entry puts every visualizer back on its own timing, which is
    // what it would draw with anyway.
    return choices;
  }
  if (isRecord(parsed)) {
    Object.entries(parsed).forEach(([lookId, raw]) => {
      const entry = readEntry(raw);
      if (entry) {
        choices.set(lookId, entry);
      }
    });
  }
  return choices;
};

let choices: Map<string, TListenerResponse> | undefined;
const listeners = new Set<() => void>();
/** Counts changes, for a reader that wants the whole record. */
let revision = 0;

const allChoices = () => {
  choices ??= readChoices();
  return choices;
};

const save = () => {
  const all = allChoices();
  if (all.size === 0) {
    removeStored(STORAGE_KEY);
  } else {
    writeStored(STORAGE_KEY, JSON.stringify(Object.fromEntries(all)));
  }
  revision += 1;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/**
 * Every visualizer's timing at once, for whoever has to send the lot
 * somewhere — the desktop's monitors, which have no store of their own. The
 * map is the store's own and is written in place, so the count of changes is
 * what a reader subscribes to.
 */
export const useAllListenerResponses = (): ReadonlyMap<
  string,
  TListenerResponse
> => {
  useSyncExternalStore(
    subscribe,
    () => revision,
    () => 0,
  );
  return allChoices();
};

/** What the listener set for `lookId`, one stable object per change. */
export const useListenerResponse = (lookId: string) =>
  useSyncExternalStore(
    subscribe,
    () => allChoices().get(lookId),
    () => undefined,
  );

/**
 * Sets one of them for `lookId`. The visualizer's own value is passed so a
 * slider brought back onto it forgets the choice rather than pinning a copy
 * of today's default.
 */
export const setListenerResponse = (
  lookId: string,
  key: TListenerResponseKey,
  value: number,
  own: number,
) => {
  const all = allChoices();
  const next: Partial<Pick<ISceneResponse, TListenerResponseKey>> = {
    ...all.get(lookId),
  };
  const clamped = clampTo(key, value);
  if (clamped === clampTo(key, own)) {
    delete next[key];
  } else {
    next[key] = clamped;
  }
  if (next[key] === all.get(lookId)?.[key]) {
    return;
  }
  if (Object.keys(next).length === 0) {
    all.delete(lookId);
  } else {
    all.set(lookId, next);
  }
  save();
};

/** Back to the timing `lookId` came with. */
export const clearListenerResponse = (lookId: string) => {
  if (allChoices().delete(lookId)) {
    save();
  }
};

// *** What each visualizer came with ******************************************

/**
 * The response in the pack the graph is drawing, by look id, reported by the
 * scene once it has loaded. The picker's listings do not carry it, and the
 * pack that is actually on screen is the one whose timing the sliders start
 * from. For this session only: loading the scene is what learns it again.
 */
const own = new Map<string, ISceneResponse>();
const ownListeners = new Set<() => void>();

const sameResponse = (left: ISceneResponse, right: ISceneResponse) =>
  left.sensitivity === right.sensitivity &&
  left.threshold === right.threshold &&
  left.attack === right.attack &&
  left.release === right.release;

export const reportOwnResponse = (
  lookId: string,
  response: ISceneResponse | undefined,
) => {
  const next = response ?? NEUTRAL_RESPONSE;
  const known = own.get(lookId);
  if (known && sameResponse(known, next)) {
    return;
  }
  own.set(lookId, next);
  ownListeners.forEach((listener) => listener());
};

const subscribeOwn = (listener: () => void) => {
  ownListeners.add(listener);
  return () => {
    ownListeners.delete(listener);
  };
};

/** The response `lookId` came with, once its scene has loaded. */
export const useOwnResponse = (lookId: string) =>
  useSyncExternalStore(
    subscribeOwn,
    () => own.get(lookId),
    () => undefined,
  );
