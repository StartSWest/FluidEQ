/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readStored, removeStored, writeStored } from './graphStorage';

/** A number per control, by the control's id. */
export type TSceneValues = Readonly<Record<string, number>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A stored entry, or undefined when nothing of it is usable. */
const readEntry = (raw: unknown): TSceneValues | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const entry: Record<string, number> = {};
  Object.entries(raw).forEach(([id, value]) => {
    if (typeof value === 'number' && Number.isFinite(value)) {
      entry[id] = value;
    }
  });
  return Object.keys(entry).length > 0 ? entry : undefined;
};

const readChoices = (key: string): Map<string, TSceneValues> => {
  const choices = new Map<string, TSceneValues>();
  const stored = readStored(key);
  if (stored === null) {
    return choices;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    // A damaged entry puts every visualizer back on its own values, which is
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

/**
 * What the listener set of each visualizer, kept under `key`: a number per
 * control per look, and only for what was moved, so a new version of a
 * visualizer brings its author's new values with it.
 */
export const createSceneValueStore = (key: string) => {
  let choices: Map<string, TSceneValues> | undefined;
  const listeners = new Set<() => void>();
  /** Counts changes, for a reader that wants the whole record. */
  let revision = 0;

  const allChoices = () => {
    choices ??= readChoices(key);
    return choices;
  };

  const save = () => {
    const all = allChoices();
    if (all.size === 0) {
      removeStored(key);
    } else {
      writeStored(key, JSON.stringify(Object.fromEntries(all)));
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

  return {
    /** Every visualizer's at once; the map is written in place. */
    useAll: (): ReadonlyMap<string, TSceneValues> => {
      useSyncExternalStore(
        subscribe,
        () => revision,
        () => 0,
      );
      return allChoices();
    },
    /** What the listener set for `lookId`, one stable object per change. */
    useValues: (lookId: string) =>
      useSyncExternalStore(
        subscribe,
        () => allChoices().get(lookId),
        () => undefined,
      ),
    /**
     * Sets one control for `lookId`. The visualizer's own value is passed so
     * a slider brought back onto it forgets the choice rather than pinning a
     * copy of today's default.
     */
    set: (lookId: string, id: string, value: number, own: number) => {
      const all = allChoices();
      const next: Record<string, number> = { ...all.get(lookId) };
      if (value === own) {
        delete next[id];
      } else {
        next[id] = value;
      }
      if (next[id] === all.get(lookId)?.[id]) {
        return;
      }
      if (Object.keys(next).length === 0) {
        all.delete(lookId);
      } else {
        all.set(lookId, next);
      }
      save();
    },
    /** Back to the values `lookId` came with. */
    clear: (lookId: string) => {
      if (allChoices().delete(lookId)) {
        save();
      }
    },
  };
};
