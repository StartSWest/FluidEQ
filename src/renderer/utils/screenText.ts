/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { screenScaleFor } from 'common/screenScale';
import type { TWindowMode } from 'common/windowMode';

/** The browser's own rem, which every size of type is a part of. */
const REM = 16;

/**
 * On a screen the app is drawn smaller for, the smallest type there is, in
 * pixels of the screen: a badge or an axis label at a 2K screen's own 9.6
 * is read from closer up on a laptop.
 */
const SMALLEST_TYPE = 10;

/**
 * The words on a screen FluidEQ is drawn smaller for (`screenScale.ts`),
 * at the size they have everywhere else: the window's zoom shrinks the
 * controls and the space between them, and the rem gives the type back what
 * it lost. Nothing is set on a screen with room, so nothing there changes.
 *
 * The Compact player is not scaled, so its words are not either.
 */
const fitTypeToScreen = (mode: TWindowMode): void => {
  const root = document.documentElement;
  const scale = mode === 'player' ? 1 : screenScaleFor(window.screen.width);
  // For the few places whose fixed sizes have to give way as well, where the
  // type has taken back the room the scale made (`SideBarSmallScreen.scss`).
  root.toggleAttribute('data-small-screen', scale !== 1);
  if (scale === 1) {
    root.style.removeProperty('font-size');
    root.style.removeProperty('--type-floor');
    return;
  }
  root.style.setProperty('font-size', `${REM / scale}px`);
  root.style.setProperty('--type-floor', `${SMALLEST_TYPE / scale}px`);
};

export default fitTypeToScreen;
