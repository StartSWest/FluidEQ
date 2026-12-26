/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DSP_LEVEL_SECTIONS,
  DSP_OUTPUT_SECTIONS,
  DSP_PLAYBACK_SECTIONS,
  DSP_SECTIONS,
  TDspSection,
} from './sections';

/** Exported so a test can forget the choice without spelling it out again. */
export const DSP_OPEN_SECTION_KEY = 'fluideq.dsp.openSection';

/**
 * The chain's rail: how wide it was dragged, and whether it is pinned beside
 * the page or folded to its glyphs (`StudioRail`). Per machine, like the open
 * section, and for the same reason: neither is part of the sound.
 */
export const DSP_RAIL_WIDTH_KEY = 'fluideq.dsp.railWidth';

/**
 * A row says what its filter holds the sound back by beside its name
 * (`railDelays.ts`), 29px of it: this much wider than the shared default,
 * until it is dragged, so no name gives way for its figure.
 */
export const DSP_RAIL_INITIAL_WIDTH = 264;

export const DSP_RAIL_PINNED_KEY = 'fluideq.dsp.railPinned';

/**
 * Which processor the DSP page was last left on.
 *
 * The page opened on the Normalizer every time — after a reload, after the
 * renderer refreshed itself, after coming back from another tab — so anyone
 * working on one stage paid two clicks for every visit to it. Remembering the
 * choice costs one string and is what every other panel in this app does with
 * the state its user set.
 *
 * Stored per machine rather than in the rack: which page is open is not part
 * of the sound, so it must never travel in an exported preset or come back
 * with an imported one.
 */
const KNOWN: readonly TDspSection[] = [
  ...DSP_LEVEL_SECTIONS.map((section) => section.id),
  ...DSP_SECTIONS.map((section) => section.id),
  ...DSP_OUTPUT_SECTIONS.map((section) => section.id),
  ...DSP_PLAYBACK_SECTIONS.map((section) => section.id),
];

export const readOpenDspSection = (fallback: TDspSection): TDspSection => {
  try {
    const stored = window.localStorage.getItem(DSP_OPEN_SECTION_KEY);
    return KNOWN.find((section) => section === stored) ?? fallback;
  } catch {
    // Storage a browser refuses to read is the same answer as no storage:
    // the page opens where it always did rather than failing to open.
    return fallback;
  }
};

export const writeOpenDspSection = (section: TDspSection): void => {
  try {
    window.localStorage.setItem(DSP_OPEN_SECTION_KEY, section);
  } catch {
    // Nothing to do and nothing to say: the page still works, it only
    // forgets, which is where it started.
  }
};

/** Asked of a DSP page already open: show this section (`openDspSection`). */
export const OPEN_DSP_SECTION_EVENT = 'fluideq-open-dsp-section';

/** The section an `OPEN_DSP_SECTION_EVENT` names, if it is one. */
export const dspSectionOf = (event: Event): TDspSection | undefined => {
  const { detail } = event as CustomEvent<unknown>;
  return KNOWN.find((section) => section === detail);
};

/**
 * The DSP page on `section`, whether it opens next or is open already: the
 * choice is remembered for the page that mounts, and told to the one that
 * is mounted. A preset being made opens on its Curve this way.
 */
export const openDspSection = (section: TDspSection): void => {
  writeOpenDspSection(section);
  window.dispatchEvent(
    new CustomEvent<TDspSection>(OPEN_DSP_SECTION_EVENT, { detail: section }),
  );
};
