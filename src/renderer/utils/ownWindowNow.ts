/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * THE WINDOW'S OWN COLOURS, PUT ON IN THE STEP THAT CHOSE THEM.
 *
 * `SceneTint` and `RainbowSource` work the window's colours and its stops
 * out from the Tint, as React draws, and paint them on the root. Under a
 * theme that is too late: its materials were on already, the window was
 * restyled whole for them, and then once more for its tint and once more for
 * its stops, 1,900 elements each time (traced 2026-12-22). A theme worn by
 * hand showed it, its colours fading in after its materials.
 *
 * So each of the two lends its step here while the window is in its own
 * colours, and whoever changes the Tint with everything else asks for it.
 * React then finds the colours on, and paints nothing. Under a scene that
 * lends the window its own, or the Studio's bench, nothing is lent: those two
 * alone know what it wears. Whoever wears a theme needs neither of them, nor
 * the painter, to say so.
 */
const steps = new Map<'window' | 'stops', () => void>();

/** The step that puts these colours on, or none while they are a scene's. */
export const lendOwnColours = (
  which: 'window' | 'stops',
  wear: (() => void) | undefined,
) => {
  if (wear) {
    steps.set(which, wear);
  } else {
    steps.delete(which);
  }
};

export const wearOwnColoursNow = () => steps.forEach((wear) => wear());
