/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Studio's made-up song, frame by frame, as a scene's uSong carries it
 * (FluidWallpapers found it, 2026-12-16: in its Showcase, Balloon Dawn's
 * balloons jumped every 8 s). The song stepped its intensity (uSong.x) and
 * cut its build (uSong.y) from 1 to 0 in one frame every sixteen beats, so
 * anything a scene placed by them jumped, while a real song's are eased by
 * the tracker (`rhythmSection.ts`). Ivan: "make sure the engine and studio
 * don't cause this in the future".
 */

import {
  STUDIO_TEST_BPM,
  STUDIO_TEST_CYCLE_BEATS,
  STUDIO_TEST_DROP_BEAT,
} from '../../../common/studioTestMusic';
import { studioRhythm } from '../../../renderer/studio/studioSignals';

const FRAME_S = 1 / 60;
const BEAT_S = 60 / STUDIO_TEST_BPM;
const CYCLE_S = STUDIO_TEST_CYCLE_BEATS * BEAT_S;

/**
 * The most either may move in one frame at 60 a second: a little over what
 * the live tracker's own eases allow (0.029 for a build letting go, 0.008
 * for intensity), where the steps were 0.15 and 1.
 */
const MOST_PER_FRAME = 0.03;

const frames = Array.from(
  { length: Math.ceil((3 * CYCLE_S) / FRAME_S) },
  (_, index) => {
    const at = index * FRAME_S;
    return { at, ...studioRhythm('showcase', at) };
  },
);

const largestStep = (values: readonly number[]) =>
  values.reduce(
    (most, value, index) =>
      index === 0 ? most : Math.max(most, Math.abs(value - values[index - 1])),
    0,
  );

describe('the Studio’s made-up song, frame by frame', () => {
  it('eases its intensity (uSong.x) and never steps it', () => {
    expect(
      largestStep(frames.map(({ intensity }) => intensity)),
    ).toBeLessThanOrEqual(MOST_PER_FRAME);
  });

  it('lets its build (uSong.y) go after the drop rather than cutting it', () => {
    expect(largestStep(frames.map(({ build }) => build))).toBeLessThanOrEqual(
      MOST_PER_FRAME,
    );
  });

  it('still builds up to the drop, and drops at once on its beat (the control)', () => {
    const dropS = STUDIO_TEST_DROP_BEAT * BEAT_S;
    const early = frames.filter(({ at }) => at < dropS);
    const before = early[early.length - 1];
    const landed = frames.find(({ at }) => at >= dropS);
    expect(before?.build).toBeGreaterThan(0.95);
    expect(before?.drop).toBe(0);
    // A drop is an event: uSong.z lands at 1 in one frame, as the live one
    // does; what a scene moves by it eases itself in (fluideq-patterns).
    expect(landed?.drop).toBeGreaterThan(0.95);
  });
});
