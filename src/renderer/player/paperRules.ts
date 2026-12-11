/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { GraphStyle } from 'common/graphStyles';
import {
  frequencyAxisSuitsLook,
  levelAxisSuitsLook,
} from 'common/graphAnalysis';

export interface IPlayerPaper {
  /** The frequency rules, down the drawing. */
  frequency: boolean;
  /** The analyser's decibel rules, across it. */
  level: boolean;
}

/**
 * The ruled paper under a measuring view in the amp's top panel: the main
 * graph's own rules, faint, and nothing else — no numbers and no gutter round
 * the drawing, which runs to the panel's edges (Ivan, 2026-10-25: "the real
 * graph lines but subtle and no paddings", "no numbers"). The song is read
 * over the picture; the picture is not an instrument to read figures off.
 *
 * Each set of rules only where it names what is drawn
 * (`frequencyAxisSuitsLook`, `levelAxisSuitsLook`); a scene is ruled both
 * ways, its spectrum standing on the graph's own lines. Whether they show is
 * the graph's switch for a measuring view and the amp's for a picture
 * (`playerGrid.ts`).
 */
// Module constants, so a panel that re-renders keeps the same object.
const BARE: IPlayerPaper = { frequency: false, level: false };
const FREQUENCY_ONLY: IPlayerPaper = { frequency: true, level: false };
const LEVEL_ONLY: IPlayerPaper = { frequency: false, level: true };
const BOTH: IPlayerPaper = { frequency: true, level: true };

export const playerPaperFor = (
  style: GraphStyle,
  {
    drawn,
    isShown,
  }: {
    /** The live trace draws the look here, or a scene does, or neither. */
    drawn: 'trace' | 'scene' | 'none';
    isShown: boolean;
  },
): IPlayerPaper => {
  if (!isShown || drawn === 'none') {
    return BARE;
  }
  if (drawn === 'scene') {
    return BOTH;
  }
  const frequency = frequencyAxisSuitsLook(style);
  const level = levelAxisSuitsLook(style);
  if (frequency && level) {
    return BOTH;
  }
  if (frequency) {
    return FREQUENCY_ONLY;
  }
  return level ? LEVEL_ONLY : BARE;
};
