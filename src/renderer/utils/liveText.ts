/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Writes a readout the page rewrites while it is being looked at — a meter's
 * figure, a frame's cost, a peak — into the text node it already has.
 *
 * `textContent =` replaces the node: the old one leaves the document and a
 * new one enters it, and the window's `:has()` rules on its outermost boxes
 * (`#root:has(> .app-workspace.is-app-full)`, `.center-workspace:has(…)`)
 * answer an insertion anywhere under them by restyling everything under
 * `body`. Measured on the Studio with a scene playing: about 1,100 elements
 * restyled nearly every frame, by the two cost readings (on the card and over
 * the stage) taking turns, which was most of the 375 ms of every second the
 * window spent restyling. Changing the data of the node that is there inserts
 * nothing, and restyles only the readout.
 *
 * Only an element whose one child is its text is written this way; anything
 * else is given its text as `textContent` always gave it, once, after which
 * it is.
 */

/**
 * How long a paced figure keeps a text before it shows the next
 * (`writePacedLiveText`): twelve changes a second, a meter's readout.
 */
export const LIVE_TEXT_PACE_MS = 80;

interface IPacedText {
  /** When its text last changed on the page. */
  shownAt: number;
  /** The newest text it was given while held; undefined when it shows it. */
  pending: string | undefined;
}

let paced = new WeakMap<Element, IPacedText>();
const waiting = new Set<Element>();
let frame: number | undefined;

const shownText = (element: Element): string => {
  const { firstChild } = element;
  return firstChild instanceof Text && firstChild === element.lastChild
    ? firstChild.data
    : (element.textContent ?? '');
};

const put = (element: Element, text: string) => {
  const { firstChild } = element;
  if (firstChild instanceof Text && firstChild === element.lastChild) {
    if (firstChild.data !== text) {
      firstChild.data = text;
    }
  } else if (element.textContent !== text) {
    element.textContent = text;
  }
};

/** A text of `element`'s still waiting for its pace is not wanted any more. */
const letGo = (element: Element) => {
  const state = paced.get(element);
  if (state) {
    state.pending = undefined;
  }
  waiting.delete(element);
};

const flush = (now: number) => {
  frame = undefined;
  waiting.forEach((element) => {
    const state = paced.get(element);
    if (!state || state.pending === undefined || !element.isConnected) {
      waiting.delete(element);
      return;
    }
    if (now - state.shownAt >= LIVE_TEXT_PACE_MS) {
      put(element, state.pending);
      state.pending = undefined;
      state.shownAt = now;
      waiting.delete(element);
    }
  });
  if (waiting.size > 0) {
    frame = requestAnimationFrame(flush);
  }
};

/** The text, on the page now. */
const writeLiveText = (element: Element | null, text: string) => {
  if (!element) {
    return;
  }
  letGo(element);
  put(element, text);
};

/**
 * The text, on the page at most every `LIVE_TEXT_PACE_MS`: for a figure that
 * follows the music itself and is on screen for the life of the window — the
 * titlebar's peak, the side meter's reading.
 *
 * New text is new layout, however small the box it is laid out in
 * (`LiveFigure`), and a frame with layout in it is a whole frame of the page:
 * it is painted and layered again, and the browser tests what the pointer
 * stands over again because something under it may have moved. Measured in
 * the running window with music on the EQ page (2026-11-26): those two
 * figures were rewritten 35 times a second between them, each one such a
 * frame. Nobody reads a number thirty times a second.
 *
 * The first text is written at once and the newest one always lands — on the
 * frame after its pace is over, never on a clock. A figure told the text it
 * shows gives up whatever it was holding, and `writeLiveText` on the same
 * element writes at once and does the same: a reading that ends (the dash at
 * rest) is never held behind the last number.
 */
export const writePacedLiveText = (element: Element | null, text: string) => {
  if (!element) {
    return;
  }
  if (shownText(element) === text) {
    letGo(element);
    return;
  }
  const state = paced.get(element);
  const now = performance.now();
  if (!state || now - state.shownAt >= LIVE_TEXT_PACE_MS) {
    put(element, text);
    paced.set(element, { shownAt: now, pending: undefined });
    waiting.delete(element);
    return;
  }
  state.pending = text;
  waiting.add(element);
  frame ??= requestAnimationFrame(flush);
};

/** Every pace forgotten, and nothing waiting: for a test that starts clean. */
export const forgetPacedLiveText = () => {
  if (frame !== undefined) {
    cancelAnimationFrame(frame);
    frame = undefined;
  }
  waiting.clear();
  paced = new WeakMap();
};

export default writeLiveText;
