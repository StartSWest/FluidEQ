/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { isAnalysisStyle } from 'common/graphAnalysis';
import type { GraphStyle } from 'common/graphStyles';
import { toggleGraphGrid, useGraphGridHidden } from '../utils/graphStyle';
import { playerPaperFor, type IPlayerPaper } from './paperRules';

/**
 * Whether the amp rules its grid over a picture - a scene, or a standard look
 * that is one. Off until asked for (Ivan, 2026-12-11: "we need an option to
 * show the grid also in the amp UI in that top part"), and remembered. Apart
 * from the graph's own switch, which is on for everybody and is the measuring
 * views': read by every scene too, a grid would have come up over all of them.
 */
const KEY = 'fluideq.player.pictureGrid';

const read = (): boolean => {
  try {
    return window.localStorage.getItem(KEY) === 'true';
  } catch {
    // Storage can be refused; off, as on a first launch.
    return false;
  }
};

let isOn = read();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePlayerPictureGrid = () =>
  useSyncExternalStore(subscribe, () => isOn);

export const togglePlayerPictureGrid = () => {
  isOn = !isOn;
  try {
    window.localStorage.setItem(KEY, String(isOn));
  } catch {
    // Remembered where storage allows; it shows what was asked either way.
  }
  listeners.forEach((listener) => listener());
};

export interface IPlayerGrid {
  /** The rules to draw now. */
  paper: IPlayerPaper;
  isShown: boolean;
  /** This look has an axis to rule at all. */
  canShow: boolean;
  toggle: () => void;
}

/**
 * The grid in the amp's top panel, for what is drawn there: a measuring view
 * on the graph's own switch, and a picture on this one.
 */
const usePlayerGrid = (
  style: GraphStyle,
  drawn: 'trace' | 'scene' | 'none',
): IPlayerGrid => {
  const isGridHidden = useGraphGridHidden();
  const isPictureGridOn = usePlayerPictureGrid();
  const isMeasuring = drawn === 'trace' && isAnalysisStyle(style);
  const isShown = isMeasuring ? !isGridHidden : isPictureGridOn;
  const whole = playerPaperFor(style, { drawn, isShown: true });
  return {
    paper: playerPaperFor(style, { drawn, isShown }),
    isShown,
    canShow: whole.frequency || whole.level,
    toggle: isMeasuring ? toggleGraphGrid : togglePlayerPictureGrid,
  };
};

export default usePlayerGrid;
