/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import { subscribeTheme } from './theme';
import { WINDOW_INK_ATTRIBUTE } from './themeInk';

/**
 * TELLS THE NATIVE WINDOW WHAT COLOUR THE SHELL'S FLOOR IS.
 *
 * Two moments show the window's own background with no page in front of it:
 * the frames before the first paint at launch, and the strip Windows opens as
 * the window is resized — which the switch between the app and the player does
 * in one step. Both are the whole window, and with a transparent background
 * both read as an empty pane of glass (Ivan, 2026-09-22). Painted in the
 * shell's own floor they read as the app, a moment before its contents arrive.
 *
 * Read back off `#root` rather than listed here. That element's background IS
 * the floor, so this is the one value by construction instead of a copy that
 * can drift — and because it is read after the cascade it is already resolved
 * to `rgb(...)`, whatever a theme wrote it as. A scene tint that repaints the
 * shell is carried for free.
 *
 * Under a theme's sheet `#root` has no ground of its own: the sheet lies
 * behind it (`ThemeSheet.scss`) and its colour is what `--surface-base` says
 * there. A clear ground reads `rgba(0, 0, 0, 0)`, and that was sent as black:
 * every window of a theme opened a black strip down its side as it was sized
 * (Ivan, 2026-12-25: "don't leave those black holes").
 */
const SOLID = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/;
const HEX = /^#[0-9a-f]{6}$/i;

const hex = (value: number) => value.toString(16).padStart(2, '0');

/** `#rrggbb`, or nothing at all if the floor cannot be read yet. */
export const readWindowFloor = (): string | undefined => {
  const root = document.getElementById('root');
  if (!root) {
    return undefined;
  }
  const style = getComputedStyle(root);
  const match = SOLID.exec(style.backgroundColor);
  if (!match) {
    const under = style.getPropertyValue('--surface-base').trim();
    return HEX.test(under) ? under : undefined;
  }
  return `#${hex(Number(match[1]))}${hex(Number(match[2]))}${hex(
    Number(match[3]),
  )}`;
};

/**
 * Publishes it on mount, whenever the theme's slider moves and whenever a
 * theme's sheet is laid or taken away, at most once a frame.
 *
 * Subscribed to the theme's store directly rather than through a hook: the
 * hook re-rendered the component it lived in, which is the app's own root,
 * so every step of a Brightness drag re-rendered the whole window — every
 * knob and switch rewritten — to send one colour to the main process. A
 * frame's worth of steps send one, read in the frame after the change, once
 * the cascade has applied it.
 *
 * On mount in an effect rather than beside the attribute the theme writes:
 * the theme is applied as soon as its module loads, which in development is
 * before style-loader has put the stylesheet in the document, and the floor
 * would read as whatever an unstyled page computes. An effect runs after the
 * cascade has, every time.
 */
const publishFloor = () => {
  const floor = readWindowFloor();
  if (!floor) {
    return;
  }
  // Every optional link is deliberate: tests stub the bridge with a handful
  // of methods, and the window's background is not worth taking a render
  // down for.
  window.electron?.ipcRenderer?.setWindowFloor?.(floor)?.catch(() => undefined);
};

const useWindowFloor = () => {
  useEffect(() => {
    publishFloor();
    let frame = 0;
    const publishSoon = () => {
      if (frame === 0) {
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          publishFloor();
        });
      }
    };
    const unsubscribe = subscribeTheme(publishSoon);
    const sheets = new MutationObserver(publishSoon);
    sheets.observe(document.documentElement, {
      attributeFilter: ['data-theme-sheet', WINDOW_INK_ATTRIBUTE],
    });
    return () => {
      sheets.disconnect();
      unsubscribe();
      window.cancelAnimationFrame(frame);
    };
  }, []);
};

export default useWindowFloor;
