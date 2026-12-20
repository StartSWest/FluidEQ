/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import barColourFor from 'main/linux/linuxBarColour';

const linear = (channel: number) => {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const channelsOf = (colour: string) =>
  [1, 3, 5].map((start) => Number.parseInt(colour.slice(start, start + 2), 16));

/** WCAG 2 contrast of white text on `colour`. */
const whiteOn = (colour: string) => {
  const [red, green, blue] = channelsOf(colour).map(linear);
  return 1.05 / (0.2126 * red + 0.7152 * green + 0.0722 * blue + 0.05);
};

describe("the colour GNOME's top bar is painted in", () => {
  it('is the window floor itself while white is readable on it', () => {
    // The control: a dark floor, all FluidEQ had before 3.0, is untouched.
    expect(barColourFor('#0E1116')).toBe('#0E1116');
    expect(barColourFor('#000000')).toBe('#000000');
    expect(barColourFor('#3a3f4b')).toBe('#3a3f4b');
  });

  it("brings a light theme's floor down until the bar's white text reads", () => {
    ['#d9d9d9', '#ffffff', '#c8d3e0', '#f4e9d2'].forEach((floor) => {
      // What the bar wore before: white on it was unreadable.
      expect(whiteOn(floor)).toBeLessThan(2);
      const bar = barColourFor(floor);
      expect(bar).toMatch(/^#[0-9a-f]{6}$/);
      // Rounding to eight bits may land a hair under 7:1.
      expect(whiteOn(bar)).toBeGreaterThan(6.8);
      // No darker than it has to be.
      expect(whiteOn(bar)).toBeLessThan(7.3);
    });
  });

  it('keeps the hue of the floor it darkens', () => {
    const [red, green, blue] = channelsOf(barColourFor('#c8d3e0'));
    expect(blue).toBeGreaterThan(green);
    expect(green).toBeGreaterThan(red);
    const grey = channelsOf(barColourFor('#d9d9d9'));
    expect(new Set(grey).size).toBe(1);
  });
});
