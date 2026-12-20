/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import {
  normalizeSceneCameraControl,
  sameSceneCameraControl,
  type ISceneCameraControl,
} from 'common/sceneCameraControl';
import { readStored, writeStored } from './graphStorage';

/**
 * How the camera of a 3D scene is moved (`common/sceneCameraControl.ts`):
 * one choice for every scene the window draws, read on every gesture by
 * `sceneInteraction.ts`, so a change holds from the next move.
 */

export const SCENE_CAMERA_CONTROL_KEY = 'fluideq.sceneCameraControl';

const read = (): ISceneCameraControl => {
  const stored = readStored(SCENE_CAMERA_CONTROL_KEY);
  if (stored === null) {
    return normalizeSceneCameraControl(undefined);
  }
  try {
    return normalizeSceneCameraControl(JSON.parse(stored));
  } catch {
    // A damaged entry means the default, which is what it stood for.
    return normalizeSceneCameraControl(undefined);
  }
};

let value = read();
const listeners = new Set<() => void>();

export const readSceneCameraControl = (): ISceneCameraControl => value;

export const setSceneCameraControl = (next: Partial<ISceneCameraControl>) => {
  const merged = normalizeSceneCameraControl({ ...value, ...next });
  if (sameSceneCameraControl(merged, value)) {
    return;
  }
  value = merged;
  writeStored(SCENE_CAMERA_CONTROL_KEY, JSON.stringify(merged));
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSceneCameraControl = (): ISceneCameraControl =>
  useSyncExternalStore(subscribe, readSceneCameraControl);

/** For a test: back to what storage holds. */
export const resetSceneCameraControlForTesting = () => {
  value = read();
  listeners.forEach((listener) => listener());
};
