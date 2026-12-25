/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { PointerEvent } from 'react';
import type { IPlayedBand, IWidthAxis, TWidthGrips } from './widthGrips';

/** What the hand is doing with the grips, for a theme to draw them so. */
export type TWidthTouch = 'near' | 'held' | undefined;

/** Another band's node, which a grip may stand beside or upon. */
export interface IOtherNode {
  id: string;
  x: number;
  y: number;
  /** A press that went nowhere: the band is picked, as by its own node. */
  onPick: (event: PointerEvent<Element>) => void;
}

/**
 * The width of the one band in hand, as `BandWidthGrips` works it: on the main
 * graph (`useWidthInHand`) and on the DSP's Equaliser (`DspEqWidth`).
 */
export interface IWidthHold {
  id: string;
  /** Its own colour, where its node is drawn in one. */
  color?: string;
  /** The Q it is set to, which is not always the one it plays at. */
  quality: number;
  /** What the one is multiplied by to be the other. */
  factor: number;
  /** The range that Q is kept in. */
  min: number;
  max: number;
  played: IPlayedBand;
  axis: IWidthAxis;
  grips: TWidthGrips;
  /** Where its node is, and how far the node reaches to each side. */
  x: number;
  y: number;
  reach: number;
  others: readonly IOtherNode[];
  /** Switched off, or the whole EQ is: drawn at rest and not to be worked. */
  isResting: boolean;
  /** Only the band is: a press goes on to what is under its grips. */
  isOff: boolean;
  /** FluidEQ draws the grips itself: the graph has none of a theme's. */
  isDrawn: boolean;
  touch: TWidthTouch;
  onTouch: (touch: TWidthTouch) => void;
  /** Shown at once and written as a drag of the node is. */
  onChange: (quality: number) => void;
  /** Back to the Q its layout gives it. */
  onHome: () => void;
  onNotch: (direction: 1 | -1) => void;
  onCommit: () => void;
  onMenu: (x: number, y: number) => void;
  /** What hears a press meant for another band's node, from a grip upon it. */
  nodeUnder: (id: string, grip: Element) => Element | null | undefined;
}
