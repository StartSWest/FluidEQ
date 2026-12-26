/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IHelpLiveFigure, THelpBox } from 'common/helpGuide';

/**
 * What a live figure turned out to be once drawn, in its own CSS pixels:
 * the part it shows (`frame`), and every control's box inside that part,
 * in the order the figure lists them — `undefined` for one the drawing has
 * nothing to match, which gets its line in the list and no circle.
 */
export interface IHelpLiveMeasure {
  readonly width: number;
  readonly height: number;
  readonly boxes: readonly (THelpBox | undefined)[];
}

interface IRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** A measure, and the corner of the drawing its frame starts at. */
export interface IHelpDrawn {
  readonly measure: IHelpLiveMeasure;
  readonly left: number;
  readonly top: number;
}

/** Below this, in the drawing's own pixels, two measurements are the same. */
const SAME = 0.25;

const near = (one: number, other: number) => Math.abs(one - other) < SAME;

export const sameDrawn = (one: IHelpDrawn, other: IHelpDrawn) =>
  // The frame's corner too: a part that moves without changing size keeps
  // every box and would leave the drawing shifted under its own clip.
  near(one.left, other.left) &&
  near(one.top, other.top) &&
  near(one.measure.width, other.measure.width) &&
  near(one.measure.height, other.measure.height) &&
  one.measure.boxes.length === other.measure.boxes.length &&
  one.measure.boxes.every((box, index) => {
    const twin = other.measure.boxes[index];
    return box === undefined || twin === undefined
      ? box === twin
      : box.every((value, at) => near(value, twin[at]));
  });

/** Cut by nothing. */
const OPEN: IRect = {
  left: Number.NEGATIVE_INFINITY,
  top: Number.NEGATIVE_INFINITY,
  right: Number.POSITIVE_INFINITY,
  bottom: Number.POSITIVE_INFINITY,
};

const cutTo = (rect: IRect, clip: IRect): IRect => ({
  left: Math.max(rect.left, clip.left),
  top: Math.max(rect.top, clip.top),
  right: Math.min(rect.right, clip.right),
  bottom: Math.min(rect.bottom, clip.bottom),
});

const clips = (overflow: string) => overflow !== 'visible' && overflow !== '';

/**
 * What can be seen of an element on screen: its rectangle cut to every
 * ancestor inside the drawing that clips what it holds. A row of a list
 * scrolled out of view still has a rectangle, below the list's own; counted,
 * the queue's remove keys reached past the bottom of the player and their
 * circle pointed at nothing.
 *
 * An ancestor is read once per measurement however many controls stand in it:
 * a figure's dozen controls share nearly all of theirs, and each was asked for
 * its style and its box again for every one of them.
 *
 * One drawn as `display: contents` has no box and clips nothing, whatever its
 * `overflow` says: its rectangle is empty, and cut to it every control in the
 * Maker's lyrics dialog was lost with its circle.
 */
const shownIn = (drawing: HTMLElement) => {
  const known = new Map<Element, IRect>();
  const clipOf = (holder: Element | null): IRect => {
    if (!holder || holder === drawing) {
      return OPEN;
    }
    const had = known.get(holder);
    if (had) {
      return had;
    }
    const outer = clipOf(holder.parentElement);
    const style = getComputedStyle(holder);
    const clip =
      style.display !== 'contents' &&
      [style.overflow, style.overflowX, style.overflowY].some(clips)
        ? cutTo(holder.getBoundingClientRect(), outer)
        : outer;
    known.set(holder, clip);
    return clip;
  };
  return (element: Element) =>
    cutTo(element.getBoundingClientRect(), clipOf(element.parentElement));
};

/**
 * The figure as drawn, or `undefined` while nothing is laid out — a test's
 * document, or a host not yet in the page — when there is nothing to read.
 *
 * Read against the drawing's own rectangle, so whatever scale it is drawn at
 * — the column's, or none in a test — divides out.
 */
const measureDrawing = (
  drawing: HTMLElement,
  figure: IHelpLiveFigure,
): IHelpDrawn | undefined => {
  const origin = drawing.getBoundingClientRect();
  if (origin.width <= 0) {
    return undefined;
  }
  const unit = origin.width / figure.width;
  const height = origin.height / unit;
  const shown = shownIn(drawing);

  /** All the selector matches, taken together; nothing of it shown is none. */
  const unionOf = (selector: string): IRect | undefined => {
    const rects = Array.from(drawing.querySelectorAll(selector))
      .map(shown)
      .filter((rect) => rect.right > rect.left && rect.bottom > rect.top);
    if (rects.length === 0) {
      return undefined;
    }
    return {
      left: (Math.min(...rects.map((rect) => rect.left)) - origin.left) / unit,
      top: (Math.min(...rects.map((rect) => rect.top)) - origin.top) / unit,
      right:
        (Math.max(...rects.map((rect) => rect.right)) - origin.left) / unit,
      bottom:
        (Math.max(...rects.map((rect) => rect.bottom)) - origin.top) / unit,
    };
  };

  const whole: IRect = { left: 0, top: 0, right: figure.width, bottom: height };
  const part = figure.frame ? unionOf(figure.frame) : undefined;
  // The room round the part, never past the drawing's own edges: beyond
  // them there is nothing drawn to show.
  const margin = figure.margin ?? 0;
  const frame = part
    ? cutTo(
        {
          left: part.left - margin,
          top: part.top - margin,
          right: part.right + margin,
          bottom: part.bottom + margin,
        },
        whole,
      )
    : whole;
  return {
    left: frame.left,
    top: frame.top,
    measure: {
      width: frame.right - frame.left,
      height: frame.bottom - frame.top,
      boxes: (figure.controls ?? []).map((control) => {
        const found = unionOf(control.target);
        return (
          found && [
            found.left - frame.left,
            found.top - frame.top,
            found.right - found.left,
            found.bottom - found.top,
          ]
        );
      }),
    },
  };
};

export default measureDrawing;
