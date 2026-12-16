/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Glitch bars never leap in a frame (Ivan, 2026-12-16, of the Arcade theme's
 * graph: "too flashy ... not good for people"). The ghosts' split followed
 * the beat's pulse, which is 1 the frame a beat lands, and a torn strip
 * appeared pushed and vanished: the graph strobed on every beat. Both the 2D
 * look and the GPU one take these steps from here.
 */

import {
  createGlitchBarsState,
  glitchSplitTarget,
  stepGlitchSplit,
  tearSignal,
} from 'renderer/graph/sceneViews/glitchBars';

const FRAME_MS = 1000 / 60;

describe('the ghosts’ split', () => {
  it('opens on a beat over several frames, never in one', () => {
    const state = createGlitchBarsState();
    const quiet = { pulse: 0, treble: 0 };
    const beat = { pulse: 1, treble: 0 };
    let last = stepGlitchSplit(state, quiet, FRAME_MS);
    const steps: number[] = [];
    for (let frame = 0; frame < 30; frame += 1) {
      const split = stepGlitchSplit(state, beat, FRAME_MS);
      steps.push(split - last);
      last = split;
    }
    // The control: the beat does open it, most of the way within half a second.
    expect(last - glitchSplitTarget(quiet)).toBeGreaterThan(
      0.8 * (glitchSplitTarget(beat) - glitchSplitTarget(quiet)),
    );
    expect(Math.max(...steps)).toBeLessThan(1);
  });

  it('closes again more slowly than it opens', () => {
    const state = createGlitchBarsState();
    const beat = { pulse: 1, treble: 0 };
    for (let frame = 0; frame < 60; frame += 1) {
      stepGlitchSplit(state, beat, FRAME_MS);
    }
    const open = state.split;
    const closed = stepGlitchSplit(state, { pulse: 0, treble: 0 }, FRAME_MS);
    expect(open - closed).toBeGreaterThan(0);
    expect(open - closed).toBeLessThan(0.5);
  });
});

describe('a torn strip', () => {
  it('slides out and back without a leap, and is gone when it is home', () => {
    const state = createGlitchBarsState();
    tearSignal(state, { onBeat: true, bass: 1 }, FRAME_MS);
    expect(state.tears.length).toBeGreaterThan(0);
    const tear = state.tears[0];
    const shifts: number[] = [Math.abs(tear.shift)];
    while (state.tears.includes(tear)) {
      shifts.push(Math.abs(tear.shift));
      tearSignal(state, { onBeat: false, bass: 1 }, FRAME_MS);
    }
    const leaps = shifts
      .slice(1)
      .map((shift, index) => Math.abs(shift - shifts[index]));
    // The control: it does move, to most of its reach.
    expect(Math.max(...shifts)).toBeGreaterThan(0.9 * Math.abs(tear.reach));
    expect(shifts[0]).toBeLessThan(3);
    expect(shifts[shifts.length - 1]).toBeLessThan(3);
    expect(Math.max(...leaps)).toBeLessThan(3);
  });
});
