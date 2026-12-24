/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { placeAcross, placeBeside } from './menuLines';

const STOPS =
  '.rich-pick__search input, .rich-pick__item, .rich-pick__footer button:not(:disabled)';

/**
 * The stop up or down leads to. Among the rows it is the one over or under on
 * screen; from the search and the actions, which stand still while the list
 * scrolls between them, it is the next in order, or Down from the search would
 * go to whatever row the list was scrolled to.
 */
const stopTowards = (
  stops: readonly HTMLElement[],
  at: number,
  down: boolean,
): HTMLElement => {
  const inOrder = (from: number) =>
    stops[(from + (down ? 1 : -1) + stops.length) % stops.length];
  if (at === -1) {
    return down ? stops[0] : stops[stops.length - 1];
  }
  const isRow = (stop: Element) => stop.classList.contains('rich-pick__item');
  if (!isRow(stops[at])) {
    return inOrder(at);
  }
  const rows = stops.filter(isRow);
  const place = placeAcross(rows, rows.indexOf(stops[at]), down);
  return place === undefined
    ? inOrder(stops.indexOf(down ? rows[rows.length - 1] : rows[0]))
    : rows[place];
};

/**
 * Up and down walk an open menu, through the search, every row it left and
 * then the caller's actions, and wrap at either end; left and right cross the
 * columns of a long list. In the search field left and right move the caret.
 *
 * Tab reaches the same places, but "New project" past forty rows is forty
 * presses away; and in the field the arrows would only move the caret.
 */
const walkMenu = (event: KeyboardEvent, menu: Element) => {
  const down = event.key === 'ArrowDown';
  const right = event.key === 'ArrowRight';
  const isAcross = down || event.key === 'ArrowUp';
  const isBeside = right || event.key === 'ArrowLeft';
  if (!isAcross && !isBeside) {
    return;
  }
  const stops = Array.from(menu.querySelectorAll<HTMLElement>(STOPS));
  const at = stops.findIndex((stop) => stop === document.activeElement);
  if (stops.length === 0) {
    return;
  }
  if (isBeside) {
    if (at === -1 || stops[at] instanceof HTMLInputElement) {
      return;
    }
    const beside = placeBeside(stops, at, right);
    if (beside !== undefined) {
      event.preventDefault();
      stops[beside].focus({ preventScroll: true });
    }
    return;
  }
  event.preventDefault();
  const next = stopTowards(stops, at, down);
  // Nearest, not the centre `focus()` scrolls to: stepping a row past the edge
  // should move the list by a row, not jump it by half its height. The heading
  // over the first row of a group comes into view with it, or arriving at the
  // top of the list left "Your projects" scrolled away.
  next.focus({ preventScroll: true });
  // jsdom has no scrollIntoView, and the tests that open this menu are not
  // about scrolling.
  if (typeof next.scrollIntoView !== 'function') {
    return;
  }
  // A row with a star is the item and the star in a holder of their own.
  const heading = (next.closest('.rich-pick__row') ?? next)
    .previousElementSibling;
  if (heading?.classList.contains('rich-pick__group')) {
    heading.scrollIntoView({ block: 'nearest' });
  }
  next.scrollIntoView({ block: 'nearest' });
};

export default walkMenu;
