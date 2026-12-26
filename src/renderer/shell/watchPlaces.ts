/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { onLayoutsLetGo } from '../utils/layoutHold';
import { PAGE_ATTRIBUTE } from '../utils/usePageMark';
import { isWindowStretched } from './windowSizing';

/**
 * WHEN THE THINGS A THEME DRAWS BEHIND HAVE MOVED: the window's
 * (`windowPlaces.ts`) and the compact player's (`player/playerPlaces.ts`).
 */

interface IWatched {
  /** What holds them all: a part that comes or goes does so in here. */
  within: HTMLElement;
  /** Every element a place is read from, as one selector. */
  marks: string;
  /**
   * The volume's line, which says how far up it is by its style. So does the
   * song's how far it has gone, which is nobody's business here.
   */
  volume: string;
  /** What else says something by an attribute, and by which. */
  hears: readonly (readonly [Element | null, readonly string[]])[];
}

/** What moves a thing when it changes: a key's own light does not. */
const MOVES =
  /^(width|height|(min|max)-|grid-template|transform|translate|margin|padding|flex|top|right|bottom|left|inset)/;

/**
 * Looks at once, and again whenever something may have moved: a page opened, a
 * row switched, a pane folded, the window sized, another song. Never on a
 * clock, and never for what only plays: at most once a frame, and not at all
 * while none of these happens. Whether anything did move is the look's to say.
 *
 * ANOTHER PAGE IS LOOKED AT THERE AND THEN, and not in the next frame. That
 * frame is the longest there is, the whole of a page laid out and painted, and
 * the drawing under it was asked for only once it had begun: the last page's
 * lay under the new one for some 100 ms (Ivan's own window, 2026-12-24). Asked
 * for as the page is put together, it is drawn on its own threads meanwhile.
 */
const watchPlaces = (
  { within, marks, volume, hears }: IWatched,
  look: () => void,
): (() => void) => {
  let frame = 0;
  const seen = new Set<Element>();
  /** Whether a part of the page is, or holds, one of them. */
  const isMarked = (node: Node) =>
    node instanceof Element &&
    (node.matches(marks) || node.querySelector(marks) !== null);
  const lookAgain = () => {
    frame = 0;
    const now = new Set(within.querySelectorAll(marks));
    seen.forEach((element) => {
      if (!now.has(element)) {
        sizes.unobserve(element);
        seen.delete(element);
      }
    });
    now.forEach((element) => {
      if (!seen.has(element)) {
        sizes.observe(element);
        // A row says by its class that it was switched, whoever did it: a
        // hand, a preset, another window.
        said.observe(element, {
          attributeFilter: element.matches(volume)
            ? ['class', 'style']
            : ['class'],
        });
        seen.add(element);
      }
    });
    look();
  };
  // Not while the window is only stretched to its size: nothing has moved in
  // the page, and where things stand on the screen is not where they stand in
  // it. Looked at once it is laid out (`windowSizing.ts`).
  const soon = () => {
    if (!isWindowStretched()) {
      frame ||= requestAnimationFrame(lookAgain);
    }
  };
  const sizes = new ResizeObserver(soon);
  const parts = new MutationObserver((changes) => {
    if (
      changes.some(({ addedNodes, removedNodes }) =>
        [...addedNodes, ...removedNodes].some(isMarked),
      )
    ) {
      soon();
    }
  });
  const said = new MutationObserver((changes) => {
    if (changes.some(({ attributeName }) => attributeName === PAGE_ATTRIBUTE)) {
      cancelAnimationFrame(frame);
      lookAgain();
    } else {
      soon();
    }
  });
  parts.observe(within, { childList: true, subtree: true });
  // Another song is another length on the same line.
  said.observe(within, { attributeFilter: ['max'], subtree: true });
  hears.forEach(([element, attributes]) => {
    if (element) {
      said.observe(element, { attributeFilter: [...attributes] });
    }
  });
  const abort = new AbortController();
  const heard = { signal: abort.signal, capture: true, passive: true };
  // A card or a pane that opens says so by the end of its own movement.
  document.addEventListener(
    'transitionend',
    ({ propertyName }) => {
      if (MOVES.test(propertyName)) {
        soon();
      }
    },
    heard,
  );
  window.addEventListener('resize', soon, heard);
  const forgetHold = onLayoutsLetGo(soon);
  lookAgain();
  return () => {
    forgetHold();
    cancelAnimationFrame(frame);
    abort.abort();
    sizes.disconnect();
    parts.disconnect();
    said.disconnect();
  };
};

export default watchPlaces;
