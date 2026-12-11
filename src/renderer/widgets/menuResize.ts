/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import {
  dragFarEdge,
  type IHeightLimits,
  type IMenuBand,
  type IMenuFrame,
  type IMenuRoom,
  MENU_MARGIN,
  stepFarEdge,
  type TMenuSide,
} from './menuFrame';

/**
 * A menu window its reader sizes (`ResizableMenu`): what a drag of one of
 * its grips or a step of the arrow keys makes of it, and how it is
 * remembered. First written for the look picker (`lookPickerResize.ts`),
 * which is still the reference; the Studio's project picker wears the same
 * grips (Ivan, 2026-11-29: "use same nice resize corners as the scenes
 * browser"), so the rules live here once, with each menu's own limits.
 *
 * The window hangs from its trigger and never covers it (`menuFrame.ts`):
 * the sides and the far edge move, and the far edge dragged back across
 * the trigger flips it to the trigger's other side.
 */

/** The smallest and largest a window may be made. Infinity: the room. */
export interface IMenuSizeLimits {
  minWidth: number;
  maxWidth: number;
  minHeight: number;
  maxHeight: number;
}

/** A window's limits, first size and memory, all a `ResizableMenu` needs. */
export interface IMenuSizing {
  limits: IMenuSizeLimits;
  defaultFrame: IMenuFrame;
  read: () => IMenuFrame;
  write: (frame: IMenuFrame) => void;
  forget: () => void;
}

/**
 * One press of an arrow on a grip: the step the app's other splitters take
 * (`KaraokePaneSplitter`), so every resizable edge here moves alike.
 */
export const KEY_STEP = 24;

export type TGrip =
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

const clampSize = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));

/** `lo` gives way to `hi`: the window's edge wins over the smallest size. */
const clampEdge = (value: number, lo: number, hi: number) =>
  Math.max(Math.min(lo, hi), Math.min(hi, value));

const isSize = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The window held between its limits, the room aside. */
export const clampFrame = (
  frame: IMenuFrame,
  limits: IMenuSizeLimits,
): IMenuFrame => ({
  ...frame,
  width: clampSize(frame.width, limits.minWidth, limits.maxWidth),
  height: clampSize(frame.height, limits.minHeight, limits.maxHeight),
});

/**
 * A remembered window, `{ width, side, height }`, or nothing when the text
 * is of any other shape: somebody else's text under the name opens the
 * window at its first size.
 */
export const parseFrame = (
  text: string,
  limits: IMenuSizeLimits,
): IMenuFrame | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (
    !isRecord(parsed) ||
    !isSize(parsed.width) ||
    !isSize(parsed.height) ||
    (parsed.side !== 'up' && parsed.side !== 'down')
  ) {
    return undefined;
  }
  return clampFrame(
    { width: parsed.width, nudge: 0, side: parsed.side, height: parsed.height },
    limits,
  );
};

/** What `parseFrame` reads back. The sideways nudge is never kept. */
export const frameText = (frame: IMenuFrame) =>
  JSON.stringify({
    width: Math.round(frame.width),
    side: frame.side,
    height: Math.round(frame.height),
  });

/**
 * A window remembered under `key` in the app's settings, which Reset
 * settings clears (`settingsReset.ts` must list the key).
 */
export const storedSizing = (
  key: string,
  limits: IMenuSizeLimits,
  defaultFrame: IMenuFrame,
): IMenuSizing => ({
  limits,
  defaultFrame,
  read: () => {
    const stored = readStored(key);
    return (
      (stored === null ? undefined : parseFrame(stored, limits)) ?? defaultFrame
    );
  },
  write: (frame) => writeStored(key, frameText(frame)),
  forget: () => removeStored(key),
});

/** Where things stood when a resize began, all in window coordinates. */
export interface IResizeStart {
  /** The window's own rectangle. */
  rect: { left: number; right: number; top: number; bottom: number };
  /** The side of its trigger it stood on. */
  side: TMenuSide;
  /** The trigger's band (`bandOf`), which the window never covers. */
  band: IMenuBand;
  /** The trigger's right edge, which the window's is measured from. */
  anchorRight: number;
  /** The part of the app window the menu may stand in, top to bottom. */
  room: IMenuRoom;
  /** The app window's width. */
  viewWidth: number;
  /** Centred on its trigger: both sides move, the middle never does. */
  isCentred?: boolean;
}

/** The far edge's grip on each side: the edge away from the trigger. */
export const farEdge = (side: TMenuSide): 'top' | 'bottom' =>
  side === 'up' ? 'top' : 'bottom';

const heightsOf = (limits: IMenuSizeLimits): IHeightLimits => ({
  min: limits.minHeight,
  max: limits.maxHeight,
});

const sideways = (
  grip: TGrip,
  start: IResizeStart,
  dx: number,
  limits: IMenuSizeLimits,
): { width: number; nudge: number } | undefined => {
  const { rect } = start;
  let { left, right } = rect;
  if (start.isCentred) {
    if (!grip.includes('left') && !grip.includes('right')) {
      return undefined;
    }
    const grown = grip.includes('left') ? -dx : dx;
    return {
      width: clampEdge(
        right - left + 2 * grown,
        limits.minWidth,
        Math.min(limits.maxWidth, start.viewWidth - 2 * MENU_MARGIN),
      ),
      nudge: 0,
    };
  }
  if (grip.includes('left')) {
    left = clampEdge(
      rect.left + dx,
      Math.max(MENU_MARGIN, rect.right - limits.maxWidth),
      rect.right - limits.minWidth,
    );
  } else if (grip.includes('right')) {
    right = clampEdge(
      rect.right + dx,
      rect.left + limits.minWidth,
      Math.min(start.viewWidth - MENU_MARGIN, rect.left + limits.maxWidth),
    );
  } else {
    return undefined;
  }
  return { width: right - left, nudge: right - start.anchorRight };
};

/**
 * The window after `grip` has been dragged by `dx`, `dy` from where it was
 * at the start. A side moves sideways, held between the smallest and largest
 * widths and inside the app window. The far edge (or a far corner) follows
 * the pointer up and down (`dragFarEdge`), flipping the window to the
 * trigger's other side once the pointer is past the trigger's middle; it is
 * whichever of top and bottom faced away from the trigger when the drag
 * began, so the grip that holds the pointer keeps moving the far edge after
 * a flip.
 */
export const dragFrame = (
  frame: IMenuFrame,
  grip: TGrip,
  start: IResizeStart,
  dx: number,
  dy: number,
  limits: IMenuSizeLimits,
): IMenuFrame => {
  const across = sideways(grip, start, dx, limits) ?? {
    width: frame.width,
    nudge: frame.nudge,
  };
  const far = farEdge(start.side);
  if (!grip.startsWith(far)) {
    return { ...frame, ...across };
  }
  const edge = (far === 'top' ? start.rect.top : start.rect.bottom) + dy;
  return {
    ...across,
    ...dragFarEdge(edge, start.side, start.band, start.room, heightsOf(limits)),
  };
};

/**
 * One press of an arrow on a focused edge: a side moves by `delta` across,
 * the far edge by `delta` up or down (`stepFarEdge`), from where the window
 * stands now.
 */
export const stepFrame = (
  frame: IMenuFrame,
  edge: 'top' | 'bottom' | 'left' | 'right',
  start: IResizeStart,
  delta: number,
  limits: IMenuSizeLimits,
): IMenuFrame => {
  if (edge === 'left' || edge === 'right') {
    return dragFrame(frame, edge, start, delta, 0, limits);
  }
  if (edge !== farEdge(start.side)) {
    return frame;
  }
  const current = {
    side: start.side,
    height: start.rect.bottom - start.rect.top,
  };
  return {
    width: frame.width,
    nudge: frame.nudge,
    ...stepFarEdge(current, delta, start.band, start.room, heightsOf(limits)),
  };
};
