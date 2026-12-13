/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import {
  previewsForSide,
  type ILookListing,
  type ILookPreviewRef,
  type TLookListingKind,
} from '../../common/lookStore';
import { useWindowColours } from '../utils/windowInk';
import { useLightWindow } from '../utils/windowSide';

/**
 * A Store picture as in the theme the person has (Ivan, 2026-12-13: "Quiero
 * que se vean las tarjetas como en el tema actual que tenga la persona"). A
 * knob's or a slider's picture is the control alone on a see-through ground,
 * drawn as on a dark window and as on a light one: the card shows the one
 * for the window it is on, over its own ground in the window's colours, and
 * turns its accent to the window's. A theme, a DSP skin and a graph style
 * bring colours of their own, and their pictures are shown as they are.
 */

/** The accent a knob's or slider's picture is drawn in: the window's own, Ocean. */
export const PICTURE_ACCENT = '#32e1ea';

const TINTED: readonly TLookListingKind[] = ['knob', 'slider'];

/**
 * Whether a picture follows the window's accent: a knob's or a slider's
 * drawn for one side of the window, which is drawn in `PICTURE_ACCENT` on a
 * see-through ground. A picture that says no side was photographed whole,
 * its ground and colours its own, and is shown as it is.
 */
export const followsAccent = (
  kind: TLookListingKind | undefined,
  preview: ILookPreviewRef | undefined,
) => kind !== undefined && TINTED.includes(kind) && preview?.side !== undefined;

/** A colour's hue in degrees and its saturation, 0 to 1, as CSS's hue-rotate reads one. */
export const hueOf = (
  colour: string,
): { hue: number; saturation: number } | undefined => {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(
    colour.trim(),
  );
  if (!match) {
    return undefined;
  }
  const [red, green, blue] = match
    .slice(1)
    .map((channel) => parseInt(channel, 16) / 255);
  const high = Math.max(red, green, blue);
  const low = Math.min(red, green, blue);
  const span = high - low;
  if (span === 0) {
    return { hue: 0, saturation: 0 };
  }
  const lightness = (high + low) / 2;
  const saturation = span / (1 - Math.abs(2 * lightness - 1));
  let hue: number;
  if (high === red) {
    hue = ((green - blue) / span) % 6;
  } else if (high === green) {
    hue = (blue - red) / span + 2;
  } else {
    hue = (red - green) / span + 4;
  }
  return { hue: (hue * 60 + 360) % 360, saturation };
};

/** A hue too washed out to turn a picture towards. */
const GREY = 0.12;

/**
 * How far to turn a picture drawn in `PICTURE_ACCENT` to wear `accent`, in
 * degrees, the short way round; none for an accent too grey to have a hue.
 */
export const accentTurn = (accent: string | undefined): number => {
  const from = hueOf(PICTURE_ACCENT);
  const to = accent === undefined ? undefined : hueOf(accent);
  if (!from || !to || to.saturation < GREY) {
    return 0;
  }
  const turn = ((((to.hue - from.hue) % 360) + 540) % 360) - 180;
  return Math.round(turn);
};

/** A look's pictures for the window this is drawn on. */
export const useShownPreviews = (look: ILookListing): ILookPreviewRef[] => {
  const isLight = useLightWindow();
  return useMemo(
    () => previewsForSide(look.previews, isLight ? 'light' : 'dark'),
    [look.previews, isLight],
  );
};

/** How far the window's accent turns a knob's or slider's picture now. */
export const useAccentTurn = (): number => {
  const [accent] = useWindowColours();
  return accentTurn(accent);
};
