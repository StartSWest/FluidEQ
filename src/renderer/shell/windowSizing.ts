/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import type { IWindowState } from 'common/windowMode';
import {
  holdLayouts,
  releaseSheet,
  stretchSheet,
  type IBoxSize,
} from '../utils/layoutHold';

/**
 * THE WINDOW KEEPS UP WITH THE HAND THAT SIZES IT (Ivan, 2026-12-25, a theme's
 * window with black down its right side and along its foot: "fix also when
 * resizing the app to be nice and don't leave those black holes while resizing
 * but keep it performant").
 *
 * Windows gives the window its new size at once and shows what the page last
 * painted in a corner of it; the rest is the bare window until the page has
 * laid itself out at that size, and by then the hand is somewhere else. Laid
 * out again at every step, a theme's window took a third of a second of each
 * in the harness.
 *
 * So while the hand is on the edge the page keeps the layout it has and is
 * scaled to the window, which is one transform and no layout at all, and it is
 * laid out for real when it is let go. In between too, each time the window
 * has gone `FURTHEST` from the size it was laid out at: a longer pull would
 * show its words visibly wide or tall.
 */
const FURTHEST = 1 / 12;

const viewport = (): IBoxSize => ({
  width: window.innerWidth,
  height: window.innerHeight,
});

const isFar = (from: IBoxSize, to: IBoxSize): boolean =>
  Math.max(
    Math.abs(to.width / from.width - 1),
    Math.abs(to.height / from.height - 1),
  ) > FURTHEST;

let isStretched = false;

/**
 * Whether the page is being shown at another size than it is laid out at:
 * where a thing stands on the screen is then not where it stands in the page.
 */
export const isWindowStretched = (): boolean => isStretched;

export interface IWindowSizing {
  /** Whether a hand is on the window's edge, as main says it. */
  setSizing: (isBeingSized: boolean) => void;
  stop: () => void;
}

export const followWindowSizing = (root: HTMLElement): IWindowSizing => {
  let isBeingSized = false;
  let laidOut = viewport();
  let letGo: (() => void) | undefined;

  const layOut = () => {
    laidOut = viewport();
    if (letGo) {
      isStretched = false;
      releaseSheet(root);
      letGo();
      letGo = undefined;
    }
  };
  const step = () => {
    const now = viewport();
    if (!isBeingSized || isFar(laidOut, now)) {
      layOut();
      return;
    }
    letGo ??= holdLayouts();
    isStretched = true;
    stretchSheet(root, laidOut, now);
  };
  // Before any other that hears it: one that measured first would have the
  // page laid out at the new size, which is the work this is here to spare.
  window.addEventListener('resize', step, { capture: true });

  return {
    setSizing: (next) => {
      if (next !== isBeingSized) {
        isBeingSized = next;
        if (!next) {
          layOut();
        }
      }
    },
    stop: () => {
      window.removeEventListener('resize', step, { capture: true });
      layOut();
    },
  };
};

const useWindowSizing = () =>
  useEffect(() => {
    const root = document.getElementById('root');
    const bridge = window.electron?.ipcRenderer;
    if (!root || !bridge) {
      return undefined;
    }
    const sizing = followWindowSizing(root);
    const forget = bridge.on('window-state-changed', (...args: unknown[]) => {
      const state = args[0] as Partial<IWindowState> | undefined;
      sizing.setSizing(state?.isBeingSized === true);
    });
    return () => {
      forget();
      sizing.stop();
    };
  }, []);

export default useWindowSizing;
