/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE COLOUR GNOME'S TOP BAR AND DOCK ARE PAINTED IN. The companion extension
 * paints their background with the window's floor colour and leaves their
 * text alone, and the Shell writes that text in white under every style it
 * has. A dark floor was all FluidEQ had until 3.0; Blued Steel, the theme 3.0
 * opens wearing, has a light one, and the clock and the status icons were
 * white on pale grey (Ivan, 2026-12-19: "los textos salen blancos y no se
 * ven").
 *
 * So the floor is painted as it is only while white is readable on it; a
 * lighter one keeps its hue and is brought down to the lightest shade that
 * still carries white text.
 */

/**
 * The most relative luminance (WCAG 2) a background may have for white on it
 * to reach 7:1, the contrast asked of small text: (1 + 0.05) / 7 - 0.05.
 */
const MOST_BAR_LUMINANCE = 1.05 / 7 - 0.05;

const toLinear = (channel: number): number => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const toChannel = (linear: number): number =>
  Math.round(
    255 *
      (linear <= 0.0031308
        ? linear * 12.92
        : 1.055 * linear ** (1 / 2.4) - 0.055),
  );

/** `colour` is `#rrggbb`; so is what comes back. */
const barColourFor = (colour: string): string => {
  const [red, green, blue] = [1, 3, 5].map((start) =>
    toLinear(Number.parseInt(colour.slice(start, start + 2), 16)),
  );
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  if (luminance <= MOST_BAR_LUMINANCE) {
    return colour;
  }
  // Scaled in linear light, so the three channels keep their proportions and
  // the bar is the same hue as the window, only deeper.
  const scale = MOST_BAR_LUMINANCE / luminance;
  return `#${[red, green, blue]
    .map((channel) =>
      toChannel(channel * scale)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

export default barColourFor;
