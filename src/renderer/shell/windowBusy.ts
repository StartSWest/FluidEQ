/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * WHAT OF THE LISTENER'S THE PAGE ALONE HOLDS, at the moment its window is
 * put away (`common/windowHold.ts`, `busy`): something they were in the
 * middle of, which a page let go takes with it and the page loaded again
 * knows nothing of.
 *
 * - A QUESTION OR A DIALOG OPEN. The app's own mark for one is
 *   `aria-modal="true"` (`CompactFrame`, `DialogFrame`): what floats over a
 *   page without blocking it does not carry it, and is not kept for.
 * - TEXT HALF WRITTEN: a reply to the forum, a message to a chat, notes. Any
 *   field of several lines a hand has written in and that is not empty.
 * - A LINE BEING WRITTEN: a search, a name. Only the one the caret is in: a
 *   line left behind has been taken (a search filters as it is typed, an
 *   address is gone to), and every page with a filled field would otherwise
 *   never be let go.
 *
 * "A hand has written in" and not "is not empty": a field the app filled by
 * itself (the address of what plays, a name as it is saved) is nobody's
 * unsaved work.
 */

const written = new WeakSet<EventTarget>();
let isWatching = false;

/**
 * Notes, from now on, each field a hand writes in. Before the window can be
 * put away, so with the app: what was written before this ran is unknown.
 */
export const watchWrittenText = (): void => {
  if (isWatching) {
    return;
  }
  isWatching = true;
  document.addEventListener(
    'input',
    (event) => {
      if (event.target) {
        written.add(event.target);
      }
    },
    true,
  );
};

const MODAL = '[aria-modal="true"], dialog[open]';
const LINES =
  'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';
/** The kinds of one-line field a person writes words in. */
const WORDS = new Set(['text', 'search', 'url', 'email']);

/** In the page and drawn: a dialog kept in the tree and hidden is not open. */
const isShown = (element: Element): boolean =>
  typeof element.checkVisibility !== 'function' || element.checkVisibility();

const textOf = (element: Element): string =>
  element instanceof HTMLTextAreaElement || element instanceof HTMLInputElement
    ? element.value
    : (element.textContent ?? '');

const isWritten = (element: Element): boolean =>
  written.has(element) && textOf(element).trim() !== '';

/** Whether letting the page go now would lose something of the listener's. */
export const isWindowBusy = (): boolean => {
  if ([...document.querySelectorAll(MODAL)].some(isShown)) {
    return true;
  }
  if ([...document.querySelectorAll(LINES)].some(isWritten)) {
    return true;
  }
  const at = document.activeElement;
  return at instanceof HTMLInputElement && WORDS.has(at.type) && isWritten(at);
};
