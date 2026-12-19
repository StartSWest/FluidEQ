/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';

/**
 * Whether FluidWallpapers is on this computer, for the words on every button
 * that sends a listener there: "Open FluidWallpapers" when it is, "Get
 * FluidWallpapers" when it is not. One answer for the whole window, asked when
 * the first button appears and again whenever the window comes back to the
 * front — which is when a listener who just installed it returns.
 *
 * Unknown reads as not installed: the press is main's decision either way
 * (`fluidWallpapers/register.ts` checks again), so the words can only be a
 * moment behind, never wrong about where the press goes.
 */

interface IFluidWallpapersBridge {
  fluidWallpapersInstalled?: () => Promise<unknown>;
  openFluidWallpapers?: (lookId?: string) => Promise<void>;
}

const bridge = (): IFluidWallpapersBridge | undefined =>
  window.electron?.ipcRenderer as IFluidWallpapersBridge | undefined;

let installed = false;
const listeners = new Set<() => void>();

const ask = () => {
  bridge()
    ?.fluidWallpapersInstalled?.()
    .then((answer) => {
      const now = answer === true;
      if (now !== installed) {
        installed = now;
        listeners.forEach((listener) => listener());
      }
      return undefined;
    })
    .catch((error: unknown) => {
      // Said as not installed; the press still asks main afresh.
      // eslint-disable-next-line no-console -- the one trace of a check that failed; the buttons say Get and the press still goes through main
      console.error('FluidWallpapers: the install check failed', error);
    });
};

const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    ask();
    window.addEventListener('focus', ask);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener('focus', ask);
    }
  };
};

const snapshot = () => installed;

export const useFluidWallpapersInstalled = (): boolean =>
  useSyncExternalStore(subscribe, snapshot, snapshot);

/** The window's answer forgotten, as a new window starts without one. */
export const resetFluidWallpapersStoreForTesting = () => {
  installed = false;
};

/**
 * FluidWallpapers itself when it is installed, its download page when not.
 * Given the scene playing, FluidWallpapers opens on that scene's page, or on
 * its gallery when it does not have it (main composes the link).
 */
export const openFluidWallpapers = (lookId?: string): void => {
  bridge()
    ?.openFluidWallpapers?.(lookId)
    .catch((error: unknown) => {
      // eslint-disable-next-line no-console -- the one trace of a press main could not carry out; nothing else is left to try from here
      console.error('FluidWallpapers: it could not be opened', error);
    });
};
