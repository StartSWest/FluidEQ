/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcRenderer } from 'electron';
import { OUTSIDE_ORNAMENTS_CHANNEL } from '../common/lookPackOrnaments';
import { PLAYER_LIGHT_CHANNEL } from '../common/lookPackPlayer';

/**
 * The renderer's side of what a worn theme hangs outside the window, which
 * main draws (`outsideOrnaments.ts`). Its own module and not a line of
 * `dspHost/bridge.ts`: that file is one of the sources the DSP receipts are
 * held to, and a theme's lights are no reason to render them again.
 */
export const outsideOrnamentsBridge = {
  wearOutsideOrnaments: (said: unknown): void =>
    ipcRenderer.send(OUTSIDE_ORNAMENTS_CHANNEL, [said]),
  /** How bright the light in the compact player's crown is, 0 to 1. */
  lightPlayerCrown: (level: number): void =>
    ipcRenderer.send(PLAYER_LIGHT_CHANNEL, [level]),
};
