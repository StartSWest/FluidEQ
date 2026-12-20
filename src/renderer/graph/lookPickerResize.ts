/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import type { IMenuFrame } from '../widgets/menuFrame';
import {
  clampFrame,
  frameText,
  type IMenuSizeLimits,
  type IMenuSizing,
  parseFrame,
} from '../widgets/menuResize';

/**
 * The look picker's window size and side: its limits and how it is
 * remembered. What a drag or an arrow makes of a window is
 * `widgets/menuResize.ts`, shared with the Studio's project picker.
 *
 * Which side of the look select it opens on is the reader's now, not only
 * its size (Ivan, 2026-11-23: "it shows above or below depending on what the
 * user intends"): the far edge dragged back across the select flips it.
 */

/**
 * The remembered window, `{ width, side, height }`. It took over from
 * `SIZE_KEY`, which held `<width>x<height>` for a window that always hung
 * under its select; that one is read once, as a window below. A value of
 * any other shape here - the reverted window that could cover its select
 * wrote `{ width, above, below }` under this name for a day - opens at the
 * first size.
 */
export const WINDOW_KEY = 'fluideq.lookPicker.window';
export const SIZE_KEY = 'fluideq.lookPicker.size';

/** The size it has always opened at, before anybody sized it. */
export const DEFAULT_WIDTH = 880;
export const DEFAULT_HEIGHT = 600;

/**
 * The smallest window is the one the narrowest app window (720px) opened it
 * at, which the layout was drawn for: the rail, then a name, its mark, a
 * maker and a version side by side (Kind goes first, `_lookPickerTiles.scss`).
 * At 600 the name and the maker were down to three letters each. The largest
 * is three screens of pictures, past which a picker is a page.
 */
export const MIN_WIDTH = 700;
export const MIN_HEIGHT = 400;
export const MAX_WIDTH = 1440;
export const MAX_HEIGHT = 1000;

const LIMITS: IMenuSizeLimits = {
  minWidth: MIN_WIDTH,
  maxWidth: MAX_WIDTH,
  minHeight: MIN_HEIGHT,
  maxHeight: MAX_HEIGHT,
};

export const DEFAULT_FRAME: IMenuFrame = {
  width: DEFAULT_WIDTH,
  nudge: 0,
  side: 'down',
  height: DEFAULT_HEIGHT,
};

const parseSize = (text: string): IMenuFrame | undefined => {
  const [width, height] = text.split('x').map(Number);
  return Number.isFinite(width) &&
    Number.isFinite(height) &&
    width > 0 &&
    height > 0
    ? clampFrame({ width, nudge: 0, side: 'down', height }, LIMITS)
    : undefined;
};

/**
 * The window it opens as. The sideways nudge is not kept: where it stands
 * across is its select's, right-aligned, and a side dragged outwards moves
 * that side alone for as long as the picker is on the page.
 */
export const readFrame = (): IMenuFrame => {
  const stored = readStored(WINDOW_KEY);
  const old = stored === null ? readStored(SIZE_KEY) : null;
  return (
    (stored === null ? undefined : parseFrame(stored, LIMITS)) ??
    (old === null ? undefined : parseSize(old)) ??
    DEFAULT_FRAME
  );
};

export const writeFrame = (frame: IMenuFrame) => {
  writeStored(WINDOW_KEY, frameText(frame));
  removeStored(SIZE_KEY);
};

export const forgetFrame = () => {
  removeStored(WINDOW_KEY);
  removeStored(SIZE_KEY);
};

/** The look picker's window, as `ResizableMenu` takes it. */
export const LOOK_PICKER_SIZING: IMenuSizing = {
  limits: LIMITS,
  defaultFrame: DEFAULT_FRAME,
  read: readFrame,
  write: writeFrame,
  forget: forgetFrame,
};
