/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useLayoutEffect } from 'react';

/**
 * WHILE SOMETHING IS BEING RESIZED, WHAT IS DRAWN IS ONLY STRETCHED (Ivan,
 * 2026-12-25, moving the divider between the graph and a theme's sliders: "it
 * repaints ... make this super fast and smooth", "same goes for the graph",
 * "same when collapsing the right pane").
 *
 * Laid out again at every step, a theme's fifteen sliders took 110 ms of each
 * one and the graph most of the rest, for a size that is gone by the next.
 * While a hold is taken, whoever draws to its box's size keeps the drawing it
 * has and scales it to the box, which the compositor does for nothing; when
 * the last hold is let go each draws once, sharp, at the size it is left at.
 *
 * Held by what moves the boxes and knows when it has stopped: the hand on the
 * divider, the panel's own slide.
 */
let holds = 0;
const waiting = new Set<() => void>();

/** Takes a hold; what comes back lets it go, once however often it is called. */
export const holdLayouts = (): (() => void) => {
  let isTaken = true;
  holds += 1;
  return () => {
    if (!isTaken) {
      return;
    }
    isTaken = false;
    holds -= 1;
    if (holds === 0) {
      [...waiting].forEach((measure) => measure());
    }
  };
};

export const areLayoutsHeld = (): boolean => holds > 0;

/** Runs once the last hold is let go. Returns the way to stop. */
export const onLayoutsLetGo = (measure: () => void): (() => void) => {
  waiting.add(measure);
  return () => {
    waiting.delete(measure);
  };
};

/** Held for as long as `isHeld`, from before the paint it begins in. */
export const useLayoutHold = (isHeld: boolean) =>
  useLayoutEffect(() => (isHeld ? holdLayouts() : undefined), [isHeld]);

/** `measure` after every hold, always the newest one. */
export const useOnLayoutsLetGo = (measure: () => void) =>
  useEffect(() => onLayoutsLetGo(measure), [measure]);

export interface IBoxSize {
  width: number;
  height: number;
}

const isBox = ({ width, height }: IBoxSize) => width > 0 && height > 0;

/**
 * Shows `sheet`, drawn for `drawn`, over a box of another size: kept at its
 * own, so nothing in it is told of the new one, and scaled from its corner.
 */
export const stretchSheet = (
  sheet: HTMLElement,
  drawn: IBoxSize,
  box: IBoxSize,
) => {
  if (!isBox(drawn) || !isBox(box)) {
    return;
  }
  Object.assign(sheet.style, {
    right: 'auto',
    bottom: 'auto',
    width: `${drawn.width}px`,
    height: `${drawn.height}px`,
    transformOrigin: '0 0',
    willChange: 'transform',
    transform: `scale(${box.width / drawn.width}, ${box.height / drawn.height})`,
  });
};

/** The sheet back to its stylesheet's place. */
export const releaseSheet = (sheet: HTMLElement) => {
  ['right', 'bottom', 'width', 'height'].forEach((name) =>
    sheet.style.removeProperty(name),
  );
  ['transform-origin', 'will-change', 'transform'].forEach((name) =>
    sheet.style.removeProperty(name),
  );
};
