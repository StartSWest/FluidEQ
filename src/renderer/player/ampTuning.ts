/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TGraphCurve } from '../utils/graphViewSettings';

/**
 * A hand on the amp's sound controls, said to whoever draws for it: the
 * faders' and the Tone's dials report each touch here (`PlayerSound`), and
 * the top panel shows the curves while the hand is on them
 * (`PlayerTuneCurves`). Events, not state: a touch is a moment, and what it
 * means for the picture - how long the curves stay - is the picture's.
 *
 * - `hold`: a press on a control; the curves stay while it lasts.
 * - `release`: the press let go; the curves start their stay from here.
 * - `nudge`: a step without a press (the wheel, an arrow key, a typed
 *   value); the curves start their stay again.
 *
 * A press or a step names the curve it moves - `eq` for a band, `tone` for
 * a Tone dial, `total` for the preamp, `voicing` for a preset - so the
 * picture can draw that one bolder (Ivan, 2026-11-30: "show the curve in
 * question bolder ... so is ez to notice").
 */
export type TAmpTouch = 'hold' | 'release' | 'nudge';

type TListener = (touch: TAmpTouch, curve: TGraphCurve | undefined) => void;

const listeners = new Set<TListener>();

export const tellAmpTouch = (touch: TAmpTouch, curve?: TGraphCurve): void => {
  listeners.forEach((listener) => listener(touch, curve));
};

export const listenToAmpTouch = (listener: TListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
