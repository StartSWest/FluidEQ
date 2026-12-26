/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDeviceRoom } from './deviceFit';

/**
 * The room a page leaves a device: what the page shows without scrolling,
 * less everything that is not the device. A stage stands under other things on
 * two of its three pages (the Mic's live bar and notices, a game's own line),
 * and a device as high as the whole page went under its foot by as much (Ivan,
 * 2026-12-23: "fix scroll in mic dsp too").
 */

/** What scrolls the page the card is on, or the window. */
export const scrollerOf = (element: Element): Element => {
  let at = element.parentElement;
  while (at && !/auto|scroll/.test(getComputedStyle(at).overflowY)) {
    at = at.parentElement;
  }
  return at ?? document.documentElement;
};

const lengthOf = (written: string): number => Number.parseFloat(written) || 0;

const isInFlow = (element: Element): boolean =>
  !/absolute|fixed/.test(getComputedStyle(element).position);

/** The boxes from the place up to the page, the page itself left out. */
const boxesBetween = (place: Element, page: Element): Element[] => {
  const boxes: Element[] = [];
  let at: Element | null = place;
  while (at && at !== page) {
    boxes.push(at);
    at = at.parentElement;
  }
  return boxes;
};

const siblingsOf = (element: Element): Element[] =>
  [...(element.parentElement?.children ?? [])].filter(
    (sibling) => sibling !== element && isInFlow(sibling),
  );

/** How much of the page's height stands over and under the place. */
const takenRound = (place: Element, page: Element): number => {
  const over =
    place.getBoundingClientRect().top -
    page.getBoundingClientRect().top -
    page.clientTop +
    (page === document.documentElement ? 0 : page.scrollTop);
  return boxesBetween(place, page).reduce((taken, box) => {
    const { bottom } = box.getBoundingClientRect();
    // Beside it is not under it: a taller list next to the stage takes none.
    const after = siblingsOf(box)
      .map((sibling) => sibling.getBoundingClientRect())
      .filter((sibling) => sibling.height > 0 && sibling.top >= bottom - 1)
      .reduce((most, sibling) => Math.max(most, sibling.bottom - bottom), 0);
    const parent = box.parentElement;
    if (!parent) {
      return taken + after;
    }
    const { paddingBottom, borderBottomWidth } = getComputedStyle(parent);
    const edge = parent === page ? 0 : lengthOf(borderBottomWidth);
    return taken + after + lengthOf(paddingBottom) + edge;
  }, over);
};

/**
 * Says the place's room now and whenever it changes: the page's size, and
 * anything that comes, goes or grows beside the place on the way up to the
 * page. Never the place's own height, which is the device's and would chase
 * itself. Returns the way to stop.
 */
export const watchPageRoom = (
  place: HTMLElement,
  say: (room: IDeviceRoom) => void,
): (() => void) => {
  const page = scrollerOf(place);
  const look = () =>
    say({
      width: place.clientWidth,
      height: Math.max(
        0,
        Math.floor(page.clientHeight - takenRound(place, page)),
      ),
    });
  const sizes = new ResizeObserver(look);
  const watch = () => {
    sizes.disconnect();
    sizes.observe(page);
    boxesBetween(place, page).forEach((box) => {
      sizes.observe(box);
      siblingsOf(box).forEach((sibling) => sizes.observe(sibling));
    });
  };
  const arrivals = new MutationObserver(() => {
    watch();
    look();
  });
  boxesBetween(place, page).forEach(({ parentElement }) => {
    if (parentElement) {
      arrivals.observe(parentElement, { childList: true });
    }
  });
  watch();
  look();
  return () => {
    sizes.disconnect();
    arrivals.disconnect();
  };
};
