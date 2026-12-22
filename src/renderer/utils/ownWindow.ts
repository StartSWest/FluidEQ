/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { LAGOON_SKY } from './rainbowPalette';
import { skyFromWindowColours, windowColoursOfSky } from './sceneOwnColours';
import type { IWindowRequest } from './sceneTintStore';
import { isHueless, withoutHue } from './windowLight';
import {
  getWindowTintSecondary,
  tintedLagoon,
  windowPrimaryColour,
  windowTintSnapshot,
  windowTintStops,
} from './windowTint';

/**
 * THE WINDOW IN ITS OWN COLOURS: what it wears under a standard look, or
 * under a scene set to Original - the listener's Tint, else Lagoon.
 *
 * One answer for two askers. `SceneTint` puts the window in it, and the look
 * picker draws its standard looks in it while a scene lends the window the
 * scene's colours (`useStandardLookInk`): a tile there is a promise of what
 * the window looks like once that look is picked, and it was drawn in the
 * scene's purples, which the window drops the moment a standard look is
 * chosen (Ivan, 2026-11-29: "let's show them in the current app colour so
 * they are real").
 */

/** The listener's Tint, as `windowTint.ts` keeps it. */
export interface IOwnWindowChoice {
  /** A hue the window's colours are turned to, or undefined for Lagoon's. */
  tint: number | undefined;
  /** A colour picked whole (`windowTint.ts`), or undefined for none. */
  colour: string | undefined;
  /** "On" (`IOwnOn`): the second colour, or undefined for the first. */
  second: string | undefined;
}

/** The Tint as it stands this moment, for a step outside React. */
export const ownWindowChoiceNow = (): IOwnWindowChoice => {
  const { tint, colour } = windowTintSnapshot();
  return { tint, colour, second: getWindowTintSecondary() };
};

/**
 * What the window is asked to wear in its own colours. The Tint's colour
 * picked whole is worn as picked, the buttons and the curve in exactly it,
 * black included on a white window, with the panes Lagoon's turned to its
 * hue; a colour with no hue (black, grey, white) has none to turn them to,
 * and leaves them Lagoon's at their own lightness, in grey (Ivan,
 * 2026-11-18: black picked put the window on a brown floor). Held at every
 * Brightness as Colours holds a scene's: a colour picked by hand that faded
 * away toward Black left the controls untinted there. A hue alone is
 * Lagoon turned to it, held the same way; nothing chosen is Lagoon itself,
 * lent, so it fades out toward Black (`lentSkyReach`).
 */
export const ownWindowRequest = ({
  tint,
  colour,
  second,
}: IOwnWindowChoice): IWindowRequest => {
  const on = { second };
  if (tint !== undefined && colour !== undefined) {
    const lent = windowColoursOfSky(tintedLagoon(tint));
    const colours = {
      ...lent,
      surface: isHueless(colour) ? withoutHue(lent.surface) : lent.surface,
      accent: colour,
      glow: second ?? colour,
    };
    return {
      sky: skyFromWindowColours(colours),
      tone: 'held',
      picked: colours,
      walk: 'brightness',
      on,
    };
  }
  if (tint === undefined) {
    return {
      sky: LAGOON_SKY,
      tone: 'lent',
      picked: undefined,
      walk: 'brightness',
      on,
    };
  }
  return {
    sky: tintedLagoon(tint),
    tone: 'held',
    picked: undefined,
    walk: 'brightness',
    on,
  };
};

/**
 * The stops the window's colourful marks wear in its own colours, before
 * the side of the Brightness is applied (`paletteForSide`): its first colour
 * alone, or a gradient to the second where the listener chose one.
 */
export const ownWindowStops = ({
  tint,
  colour,
  second,
}: IOwnWindowChoice): string[] =>
  windowTintStops(windowPrimaryColour(tint, colour), second);
