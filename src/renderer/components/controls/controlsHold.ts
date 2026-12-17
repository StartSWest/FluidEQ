/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The room the picker takes over (`ControlsPicker`): the box of what it
 * stands in for, measured as it is pressed open, so the menu round it is as
 * wide and as tall with the picker in it as it was with its rows and
 * nothing moves when one becomes the other.
 */
export interface IControlsHold {
  width: number;
  height: number;
}
