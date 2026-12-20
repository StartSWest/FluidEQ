/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type RefObject, useLayoutEffect, useRef } from 'react';

/**
 * How much of the row's wording is shown, most first: everything; the
 * groups' captions given up; then Add's and Clear's words, so the saved EQ
 * key keeps the name of the one that is loaded and the tabs keep what they hold —
 * at 1600 px that was the difference between "15 · Movie · On" shown and not
 * (Ivan, 2026-11-20, choosing it: "yes, my answer is the recommended"); then
 * what each tab holds ("15", the preset's name, Off), the tabs keeping their
 * names; then the tools' words too, each
 * left its glyph and its tooltip (Auto EQ keeps its word); then the tabs' own
 * words, each tab its glyph and its tooltip, the open one still underlined.
 * The tabs' chips go before the tools' words because a tool without its word
 * is a glyph to learn, and a tab without its chip still says what it is; the
 * tabs' words go last because they are where the page is.
 *
 * Last of all, Auto EQ's own name, its glyph and its tooltip left, for a
 * language whose name for it is long: the amp at its one width ran
 * "Égalisation auto" 39 px past the row's end (491 px of tools in 452) with
 * everything else already down to glyphs (2026-11-28). English, German and
 * Russian never get here; they keep the word.
 */
const FITS = [
  'full',
  'uncaptioned',
  'quiet-bands',
  'bare-tabs',
  'icons',
  'icon-tabs',
  'icon-auto',
] as const;

/**
 * THE TOOL ROW NEVER WRAPS AND NEVER RUNS OFF (Ivan, 2026-11-17, B1): the
 * first of `FITS` whose tools fit the room the tabs leave, written on the row
 * as `data-fit` for the stylesheet. Measured, not a breakpoint: the words are
 * a French or a Russian row's as well as an English one's, a band design's
 * name or a running Smart EQ's mode, and a width that suits one of them
 * clips another. Tried in order on the element itself within the one
 * layout pass, so no level is ever painted that does not fit.
 *
 * Measured again when the room changes and when the tools' own width does
 * (another tab's tools, a word that changed); trying the levels ends where it
 * started for the same content, so the observer is not woken by its own
 * answer.
 */
/**
 * THE TABS SAY THE SAME ON EVERY TAB (Ivan, 2026-12-02: the preset's name
 * came back in full on the Tone tab at a width where Your EQ's had hidden
 * it). The tabs' own part of the fit — what each holds, then their words —
 * is written apart, as `data-tabs-fit`, and is the deepest level any tab's
 * tools need at this width; only the tools' part (`data-fit`) is the open
 * tab's own. A tab that is not open has no tools in the row to measure, so
 * each tab's tools are remembered as last measured at every level: their
 * width at a level is their content's, the same at any window width, and
 * only goes stale if that tab's content changes while another is open — it
 * is measured again the moment it opens. A tab not opened yet this mount
 * counts for nothing.
 */
const useToolRowFit = (
  row: RefObject<HTMLElement | null>,
  slot: RefObject<HTMLElement | null>,
  tools: RefObject<HTMLElement | null>,
  tab = '',
) => {
  // Each tab's tools, as wide as they were at each of `FITS`.
  const remembered = useRef(new Map<string, readonly number[]>());
  useLayoutEffect(() => {
    const rowElement = row.current;
    const slotElement = slot.current;
    const toolsElement = tools.current;
    if (!rowElement || !slotElement || !toolsElement) {
      return undefined;
    }
    const fit = () => {
      // Every level tried on the element itself within the one layout pass:
      // the room the tabs leave at it, and the open tab's tools at it.
      // Indexed as `FITS` is.
      const room: number[] = [];
      const own: number[] = [];
      FITS.forEach((level) => {
        rowElement.dataset.fit = level;
        rowElement.dataset.tabsFit = level;
        room.push(slotElement.clientWidth);
        own.push(toolsElement.offsetWidth);
      });
      remembered.current.set(tab, own);
      const widths = [...remembered.current.values()];
      const tabsAt = room.findIndex((space, at) =>
        widths.every((width) => width[at] <= space),
      );
      const tabsFit = tabsAt < 0 ? FITS.length - 1 : tabsAt;
      // The open tab's tools then take what the tabs leave at that level:
      // never a deeper level than the tabs', since its own widths are among
      // those the tabs' level was chosen to fit.
      const toolsAt = own.findIndex((width) => width <= room[tabsFit]);
      rowElement.dataset.tabsFit = FITS[tabsFit];
      rowElement.dataset.fit = FITS[toolsAt < 0 ? FITS.length - 1 : toolsAt];
    };
    fit();
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(fit);
    observer.observe(slotElement);
    observer.observe(toolsElement);
    return () => observer.disconnect();
  }, [row, slot, tools, tab]);
};

export default useToolRowFit;
