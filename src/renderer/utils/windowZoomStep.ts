/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IWindowState } from '../../common/windowMode';
import {
  DEFAULT_ZOOM_STEP,
  isZoomStep,
  type TZoomStep,
} from '../../common/windowZoomSteps';
import { reportError } from './logger';

/**
 * The window's zoom size as main holds it (`main/windowZoom.ts`): heard from
 * the window state main sends at every zoom, by the keys or by the main
 * menu's Look column, and read once when first needed. The window keeps no
 * zoom of its own: a size chosen here is asked of main, and shown once main
 * says the window is at it.
 */

let step: TZoomStep = DEFAULT_ZOOM_STEP;
const listeners = new Set<() => void>();
let stopListening: (() => void) | undefined;

const hear = (state: Partial<IWindowState> | undefined) => {
  const next = state?.zoomStep;
  if (!isZoomStep(next) || next === step) {
    return;
  }
  step = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  const bridge = window.electron?.ipcRenderer;
  if (!stopListening && bridge) {
    stopListening = bridge.on('window-state-changed', (...args: unknown[]) =>
      hear(args[0] as Partial<IWindowState> | undefined),
    );
    bridge
      .getWindowState()
      .then(hear)
      .catch((error: unknown) =>
        reportError('Reading the window zoom size', error),
      );
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && stopListening) {
      stopListening();
      stopListening = undefined;
    }
  };
};

const read = () => step;

export const useWindowZoomStep = (): TZoomStep =>
  useSyncExternalStore(subscribe, read, read);

/** One of the sizes, asked of main, which zooms the window and says so. */
export const chooseWindowZoomStep = (next: TZoomStep): void => {
  window.electron?.ipcRenderer
    .setWindowZoom(next)
    .catch((error: unknown) =>
      reportError(`Zooming the window to ${next}%`, error),
    );
};
