/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Synthwave came back on 2026-11-29, redrawn (Ivan: "put back the standard
 * viz that was on the old blue ... make it nicer"). Two of its first drafts
 * passed every check and looked wrong: the sun's cuts each took as much as
 * the gap to the next one, so its lower half showed as a few hairlines; and
 * the spectrum stood with its bass in the middle, so the loudest band covered
 * the sun's foot and every cut in it. Both are rules of the layout, which the
 * page and the engine both draw from, so they are held here, each beside the
 * control that shows the rule is measuring something.
 */

import {
  RANGE_POINTS,
  createSynthwaveState,
  placeStars,
  readSynthwave,
  sunCuts,
  synthwaveCopy,
} from '../../../../renderer/graph/sceneViews/synthwaveLayout';

const plot = { left: 0, right: 1000, top: 0, bottom: 400 };
const band = { top: 0, bottom: 400, flipped: false, opacity: 1 };
const quiet = { bass: 0, pulse: 0 };

/** A reading of one level everywhere across the plot. */
const flat = (level: number) => {
  const xs = new Float64Array(64).map((_, i) => (i / 63) * 1000);
  const levels = new Float64Array(64).fill(level);
  return {
    plot,
    window: { width: 1000, height: 400 },
    xs,
    levels,
    deltaMs: 16,
    music: {
      bass: 0,
      mid: 0,
      treble: 0,
      energy: 0.5,
      pulse: 0,
      onBeat: false,
      clock: 1,
      step: 0.016,
    },
  };
};

describe('Synthwave sun', () => {
  it('shows more of its lower half than its cuts take away', () => {
    const { horizon, sun, sunY } = synthwaveCopy(band, 1, plot, 400, quiet);
    [0, 0.25, 0.5, 0.75].forEach((slide) => {
      let cut = 0;
      sunCuts(sunY, sun, horizon, slide, (_top, height) => {
        cut += height;
      });
      // The control: the cut part is real, not nothing.
      expect(cut).toBeGreaterThan(0);
      // The disc between its middle and the horizon stays mostly disc.
      expect(cut / (horizon - sunY)).toBeLessThan(0.45);
    });
  });

  it('keeps every cut inside the visible lower half', () => {
    const { horizon, sun, sunY } = synthwaveCopy(band, 1, plot, 400, quiet);
    sunCuts(sunY, sun, horizon, 0.4, (top, height) => {
      expect(top).toBeGreaterThanOrEqual(sunY);
      expect(top + height).toBeLessThanOrEqual(horizon);
    });
  });

  it('slides its cuts down as the music plays', () => {
    const { horizon, sun, sunY } = synthwaveCopy(band, 1, plot, 400, quiet);
    const tops = (slide: number) => {
      const out: number[] = [];
      sunCuts(sunY, sun, horizon, slide, (top) => out.push(top));
      return out;
    };
    expect(tops(0.3)[1]).toBeGreaterThan(tops(0)[1]);
  });
});

describe('Synthwave near range', () => {
  it('leaves the saddle under the sun lower than its sides', () => {
    const state = createSynthwaveState();
    readSynthwave(flat(0.8), state);
    // Index 0 is the bass at both edges, RANGE_POINTS the middle.
    expect(state.ridge[RANGE_POINTS]).toBeLessThan(state.ridge[0] * 0.6);
    // The control: a loud reading does stand up at the sides.
    expect(state.ridge[0]).toBeGreaterThan(0.5);
  });

  it('stands nothing up in silence', () => {
    const state = createSynthwaveState();
    readSynthwave(flat(0), state);
    expect(Math.max(...state.ridge)).toBe(0);
  });
});

describe('Synthwave stars', () => {
  it('keep off the sun and out of the land', () => {
    const avoid = { x: 500, y: 150, radius: 120 };
    const placed: [number, number][] = [];
    placeStars(
      { clock: 1, treble: 0.5 },
      1000,
      0,
      232,
      avoid,
      () => 200,
      (x, y) => placed.push([x, y]),
    );
    // The control: there is a sky full of them.
    expect(placed.length).toBeGreaterThan(20);
    placed.forEach(([x, y]) => {
      expect(Math.hypot(x - avoid.x, y - avoid.y)).toBeGreaterThanOrEqual(
        avoid.radius,
      );
      expect(y).toBeLessThanOrEqual(198);
    });
  });
});
