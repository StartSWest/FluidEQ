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

/**
 * The whole box of `rows`, for a picker that takes the place of that one
 * element (the tray of the titlebar menu's look column). To the fraction of
 * a pixel the layout gave it: rounded, the menu would settle a pixel off.
 */
export const controlsHoldOver = (
  rows: Element | null | undefined,
): IControlsHold | undefined => {
  if (!rows) {
    return undefined;
  }
  const { width, height } = rows.getBoundingClientRect();
  return { width, height };
};

/**
 * The inside of `menu`, less its own padding, for a picker that takes the
 * place of everything in it (the amp's menu).
 */
export const controlsHoldInside = (
  menu: Element | null | undefined,
): IControlsHold | undefined => {
  if (!menu) {
    return undefined;
  }
  const { width, height } = menu.getBoundingClientRect();
  const style = getComputedStyle(menu);
  const edges = (...sides: string[]) =>
    sides.reduce((sum, side) => sum + (parseFloat(side) || 0), 0);
  return {
    width: Math.max(
      0,
      width -
        edges(
          style.paddingLeft,
          style.paddingRight,
          style.borderLeftWidth,
          style.borderRightWidth,
        ),
    ),
    height: Math.max(
      0,
      height -
        edges(
          style.paddingTop,
          style.paddingBottom,
          style.borderTopWidth,
          style.borderBottomWidth,
        ),
    ),
  };
};
