/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import centredSweep from '../widgets/centredSweep';

/**
 * What a fader of the amp's is, whoever draws it: the app's own
 * (`PlayerFader`) or the worn theme's (`AmpDeviceFader`).
 */
export interface IFaderRange {
  min: number;
  max: number;
  step: number;
  /** The value the lit part grows from — flat, for every fader here. */
  zero: number;
}

/** Decimals a step can land on, so a written value never carries float dust. */
export const decimalsOf = (step: number) =>
  step < 1 ? Math.ceil(-Math.log10(step)) : 0;

/** A gain as the EQ page prints one: a sign on both sides of flat, one decimal. */
export const gainText = (value: number) => {
  if (value === 0) {
    return '0.0';
  }
  return `${value > 0 ? '+' : '−'}${Math.abs(value).toFixed(1)}`;
};

/**
 * The travel stands `zero` at its middle, as every band's is.
 *
 * The preamp runs from -60 dB to +20: on an even travel its flat sat three
 * quarters up, apart from the flat line every band beside it shares (Ivan,
 * 2026-09-24: "center 0 on top not to the side"). So the input carries a
 * position, not the value, through `centredSweep` — which for a band's
 * ±20 dB is the even travel it always had — and a step of the input is one
 * of the value's steps where the travel is finest.
 */
const faderTravel = ({ min, max, step, zero }: IFaderRange) => {
  const sweep = centredSweep(min, zero, max);
  const finest = Math.min(zero - min, max - zero);
  // The value's span the whole travel would have at its finest rate.
  const travel = finest > 0 ? 2 * finest : max - min;
  const decimals = decimalsOf(step);
  return {
    toPosition: sweep.toPosition,
    /** The step of the value a position is nearest to. */
    toStep: (position: number) =>
      Number(
        (Math.round(sweep.toValue(position) / step) * step).toFixed(decimals),
      ),
    positionStep: travel > 0 ? step / travel : 1,
  };
};

export default faderTravel;
