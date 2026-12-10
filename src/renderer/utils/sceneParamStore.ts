/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useSyncExternalStore } from 'react';
import type { IScenePackParam } from 'common/scenePacks';
import { createSceneValueStore, type TSceneValues } from './sceneValueStore';

/**
 * A Plus visualizer's own controls, as the listener set them: how many
 * elements it scatters, how much fire it throws, how far it travels - what
 * each one is belongs to the visualizer, which declares them itself, so this
 * store knows only a number per control per visualizer.
 *
 * The Studio is where an author decides what a scene comes with. This is the
 * same controls on the other side of the glass, for whoever is watching, and
 * it works the way the attack and release beside it do: a control the
 * listener has not moved is not stored, so a new version of a visualizer
 * brings its author's new value with it and only what was actually changed
 * stays put. Kept on this computer, by look id, for every version.
 */

export type TListenerParams = TSceneValues;

const store = createSceneValueStore('fluideq.sceneParams');

/**
 * Every visualizer's controls at once, for whoever has to send the lot
 * somewhere — the desktop's monitors, which have no store of their own. The
 * map is the store's own and is written in place, so the count of changes is
 * what a reader subscribes to.
 */
export const useAllListenerParams = store.useAll;

/** What the listener set for `lookId`, one stable object per change. */
export const useListenerParams = store.useValues;

/**
 * Sets one control for `lookId`. The scene's own tuner clamps what it is
 * given, so a control whose range an author narrows in a new version cannot
 * carry a value out of it.
 */
export const setListenerParam = store.set;

/** Back to the controls `lookId` came with. */
export const clearListenerParams = store.clear;

// *** What each visualizer came with ******************************************

/**
 * The controls in the pack the graph is drawing, by look id, reported by the
 * scene once it has loaded: their ids, their names in the listener's own
 * language, their range and the value their author gave them. The picker's
 * listings do not carry them, and there is nothing to draw a row from until
 * the pack that is actually on screen has arrived. For this session only.
 */
const own = new Map<string, readonly IScenePackParam[]>();
const ownListeners = new Set<() => void>();

const sameParams = (
  left: readonly IScenePackParam[],
  right: readonly IScenePackParam[],
) =>
  left.length === right.length &&
  left.every((param, index) => {
    const other = right[index];
    return (
      other !== undefined &&
      param.id === other.id &&
      param.min === other.min &&
      param.max === other.max &&
      param.value === other.value
    );
  });

export const reportOwnParams = (
  lookId: string,
  params: readonly IScenePackParam[],
) => {
  const known = own.get(lookId);
  if (known && sameParams(known, params)) {
    return;
  }
  own.set(lookId, params);
  ownListeners.forEach((listener) => listener());
};

const subscribeOwn = (listener: () => void) => {
  ownListeners.add(listener);
  return () => {
    ownListeners.delete(listener);
  };
};

/** The controls `lookId` came with, once its scene has loaded. */
export const useOwnParams = (lookId: string) =>
  useSyncExternalStore(
    subscribeOwn,
    () => own.get(lookId),
    () => undefined,
  );
