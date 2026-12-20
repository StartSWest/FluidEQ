/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcRenderer } from 'electron';
import { FLUIDWALLPAPERS_CHANNELS } from '../common/fluidWallpapers';

/**
 * The window's side of `fluidWallpapers/register.ts`: whether FluidWallpapers
 * is on this computer, and a press that opens it or its download page. Its own
 * module, like `lightingBridge`, so `api.ts` gains one line.
 */
const fluidWallpapersBridge = {
  /** Main's answer is `unknown` here on purpose: the window checks it. */
  fluidWallpapersInstalled: (): Promise<unknown> =>
    ipcRenderer.invoke(FLUIDWALLPAPERS_CHANNELS.installed),
  /** With the look playing, that scene's page in FluidWallpapers. */
  openFluidWallpapers: (lookId?: string): Promise<void> =>
    ipcRenderer.invoke(FLUIDWALLPAPERS_CHANNELS.open, lookId) as Promise<void>,
  desktopMovedDue: (): Promise<unknown> =>
    ipcRenderer.invoke(FLUIDWALLPAPERS_CHANNELS.movedDue),
  desktopMovedAnswered: (): Promise<void> =>
    ipcRenderer.invoke(FLUIDWALLPAPERS_CHANNELS.movedAnswered) as Promise<void>,
};

export default fluidWallpapersBridge;
