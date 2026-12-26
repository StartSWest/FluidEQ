/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * THE WINDOW THAT COMES IN IS SEEN ONCE IT STANDS (Ivan, 2026-12-25: "when
 * doing the show swipe the band sliders part flickers like repaints to
 * position").
 *
 * A theme's parts are drawn before it goes on, in the places the theme before
 * it leaves them. Its own frame may be a few pixels thicker: the row of sliders
 * is 372 high under one theme and 400 under another. The page finds that out as
 * it is laid out, stretches what was drawn, and has it drawn again, which took
 * 270 to 520 ms of a sweep of 760, all of it in sight. So the sweep waits, with
 * the window before still seen and still moving, until every part is painted
 * for the place it has.
 */

/** Frames in a row with everything in its place: a page moves things in steps. */
const STILL_FRAMES = 3;

const parts = new Set<() => boolean>();

/** A part that is painted some time after its place is known says when it is. */
export const standsWhen = (isStanding: () => boolean): (() => void) => {
  parts.add(isStanding);
  return () => {
    parts.delete(isStanding);
  };
};

/** Calls `go` once everything stands; never, if `isOver` by then. */
export const onceItStands = (go: () => void, isOver: () => boolean) => {
  let still = 0;
  const look = () => {
    if (isOver()) {
      return;
    }
    still = [...parts].every((isStanding) => isStanding()) ? still + 1 : 0;
    if (still >= STILL_FRAMES) {
      go();
    } else {
      requestAnimationFrame(look);
    }
  };
  requestAnimationFrame(look);
};
