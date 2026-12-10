/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IAmbientParam } from 'common/sceneAmbient';
import { createSceneValueStore } from './sceneValueStore';

/**
 * The sliders of a scene's elements in the window (`sceneAmbient.ts`) - how
 * many birds cross it, how much its sparks show - as the listener set them,
 * kept as the scene's own controls are (`sceneParamStore.ts`).
 */
const store = createSceneValueStore('fluideq.sceneAmbient');

export const useListenerAmbient = store.useValues;
export const setListenerAmbient = store.set;
export const clearListenerAmbient = store.clear;

// *** What each visualizer came with ******************************************

const NONE: readonly IAmbientParam[] = [];

/** The sliders in the pack the graph is drawing, by look id, this session. */
const own = new Map<string, readonly IAmbientParam[]>();
const ownListeners = new Set<() => void>();

export const reportOwnAmbient = (
  lookId: string,
  params: readonly IAmbientParam[] = NONE,
) => {
  if (own.get(lookId) === params) {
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

/** The window sliders `lookId` came with, once its scene has loaded. */
export const useOwnAmbient = (lookId: string): readonly IAmbientParam[] =>
  useSyncExternalStore(
    subscribeOwn,
    () => own.get(lookId) ?? NONE,
    () => NONE,
  );
