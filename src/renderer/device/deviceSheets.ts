/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TDeviceSheet } from './devicePaint';

/** The sheets a device paints its groups on, and a way to give them all back. */
export interface IDeviceSheets {
  sheet: TDeviceSheet;
  /**
   * Lets go of every sheet that is kept. Each is emptied by its size, at
   * once: one only forgotten is held until its thread next clears up, and a
   * thread with nothing to draw does not.
   */
  shed: () => void;
}

/** No smaller sheet is made: a lamp's and a needle's are then the same. */
const LEAST = 64;

/** The side a sheet is made with: few sizes, so that they are found again. */
export const sheetSide = (length: number): number =>
  2 ** Math.ceil(Math.log2(Math.max(LEAST, length)));

/**
 * Sheets for the groups of a drawing that are painted apart, kept from frame
 * to frame, since making one is the dear part, and taken again by the next
 * group as soon as one is done. One each, as large as the device, was a
 * hundred and twenty-eight of them for a curve that dims its columns.
 */
const createDeviceSheets = (): IDeviceSheets => {
  const free = new Map<string, OffscreenCanvas[]>();
  const sheet: TDeviceSheet = (width, height) => {
    const [wide, high] = [sheetSide(width), sheetSide(height)];
    const size = `${wide}x${high}`;
    const kept = free.get(size) ?? [];
    free.set(size, kept);
    const canvas = kept.pop() ?? new OffscreenCanvas(wide, high);
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('no canvas for a group');
    }
    context.reset();
    return {
      canvas,
      context,
      done: () => {
        kept.push(canvas);
      },
    };
  };
  return {
    sheet,
    shed: () => {
      free.forEach((kept) =>
        kept.forEach((canvas) => {
          canvas.width = 0;
          canvas.height = 0;
        }),
      );
      free.clear();
    },
  };
};

export default createDeviceSheets;
