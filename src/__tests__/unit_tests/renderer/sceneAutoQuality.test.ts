/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  SCENE_AUTO_FLOOR,
  SCENE_AUTO_MIN_FPS,
} from '../../../common/scenePerformance';
import { judgedIntervalMs } from '../../../renderer/graph/frameCadence';
import {
  createCostLadder,
  createWarmupLadder,
  type ICostLadder,
} from '../../../renderer/graph/sceneLadder';

/**
 * Auto as Ivan asked for it on 2026-11-28: "always start at full res then it
 * lowers only if really less than 24 fps to try achieve a constant 24 as
 * minimum because it tends to lower res easy I dont want that".
 *
 * Every frame here is a frame the scene drew, played the way the engine
 * plays it: the GPU's cost follows the picture's pixels, a frame reaches the
 * screen no sooner than the display's beat or the listener's cap allows and
 * no sooner than the GPU finishes it, and the ladder is told what the worker
 * tells the page — the reading, the interval it is judged against
 * (`judgedIntervalMs`), and the worker's count of drawn frames with the
 * time of the last.
 */

const SIXTY = 1000 / 60;
const BUDGET = 1000 / SCENE_AUTO_MIN_FPS;

/** A deterministic wobble of up to `amount` either way. */
const wobble = (frame: number, amount: number) =>
  1 + amount * Math.sin(frame * 1.7) * Math.cos(frame * 0.37);

interface IPassage {
  /** What a frame costs the GPU at the panel's own size, in milliseconds. */
  native: number;
  seconds: number;
  /** The display's beat. */
  displayMs?: number;
  /** The listener's cap: 0 for every frame the display offers. */
  paceMs?: number;
  jitter?: number;
  /** Frames, by their index in this passage, that cost this much instead. */
  spikes?: Readonly<Record<number, number>>;
  /** A driver with no GPU clock: only the pipeline and the gaps say. */
  noClock?: boolean;
  /**
   * The page's frames per drawn frame: while the GPU is busy the page keeps
   * asking at the display's beat and is answered with the same frame.
   */
  pageFramesPerDrawn?: number;
}

interface IPlayed {
  /** The size each drawn frame was drawn at. */
  sizes: number[];
  /** The frame rate each drawn frame was delivered at. */
  rates: number[];
}

const createPlayer = (ladder: ICostLadder) => {
  let drawnFrames = 0;
  let atMs = 0;
  let frame = 0;
  return ({
    native,
    seconds,
    displayMs = SIXTY,
    paceMs = 0,
    jitter = 0,
    spikes = {},
    noClock = false,
    pageFramesPerDrawn = 1,
  }: IPassage): IPlayed => {
    const sizes: number[] = [];
    const rates: number[] = [];
    let elapsed = 0;
    let index = 0;
    while (elapsed < seconds * 1000) {
      const scale = ladder.scale();
      const cost = spikes[index] ?? native * scale ** 2 * wobble(frame, jitter);
      const gapMs = Math.max(cost, paceMs, displayMs);
      atMs += gapMs;
      elapsed += gapMs;
      drawnFrames += 1;
      sizes.push(scale);
      rates.push(1000 / gapMs);
      for (let page = 0; page < pageFramesPerDrawn; page += 1) {
        ladder.frame(
          {
            ...(noClock ? {} : { costMs: cost }),
            behind: cost > Math.max(paceMs, displayMs) ? 1 : 0,
          },
          judgedIntervalMs(displayMs, gapMs, paceMs),
          'shown',
          { frames: drawnFrames, atMs },
        );
      }
      frame += 1;
      index += 1;
    }
    return { sizes, rates };
  };
};

const changes = (sizes: number[]) =>
  sizes.filter((size, index) => index > 0 && size !== sizes[index - 1]).length;

const auto = (top = 1) =>
  createCostLadder(top, SCENE_AUTO_FLOOR, SCENE_AUTO_MIN_FPS);

/** The old rule, which Balanced and Full keep: every frame the display asks. */
const displayRule = (top = 1) => createCostLadder(top, SCENE_AUTO_FLOOR);

describe('Auto starts whole', () => {
  it('starts at the panel’s whole size, not the supersampled one', () => {
    expect(auto().scale()).toBe(1);
    expect(auto(2).scale()).toBe(1);
  });

  it('stays whole at a steady thirty frames a second on a sixty-hertz display', () => {
    const ladder = auto();
    const played = createPlayer(ladder)({
      native: 1000 / 30,
      seconds: 60,
      jitter: 0.08,
    });
    expect(new Set(played.sizes)).toEqual(new Set([1]));
    // The control: the display's rule shrinks the same scene.
    const control = displayRule();
    createPlayer(control)({ native: 1000 / 30, seconds: 60, jitter: 0.08 });
    expect(control.scale()).toBeLessThan(1);
  });

  it('stays whole through a lone 40 ms frame and a compile', () => {
    const ladder = auto();
    const play = createPlayer(ladder);
    // The program's first draws carry the driver's compile; later, one
    // heavy frame, one far heavier, and a stall longer than a second.
    const played = play({
      native: 12,
      seconds: 40,
      spikes: {
        0: 400,
        1: 300,
        2: 300,
        3: 250,
        4: 200,
        5: 120,
        600: 40,
        1200: 300,
        1800: 1200,
      },
    });
    expect(new Set(played.sizes)).toEqual(new Set([1]));
  });

  it('does not count one drawn frame the page was answered with many times', () => {
    const ladder = auto();
    const play = createPlayer(ladder);
    play({ native: 12, seconds: 5 });
    // A half-second frame, then normal ones, the page asking forty times
    // while the GPU held it.
    play({
      native: 12,
      seconds: 0.1,
      spikes: { 0: 500 },
      pageFramesPerDrawn: 40,
    });
    const after = play({ native: 12, seconds: 10 });
    expect(new Set(after.sizes)).toEqual(new Set([1]));
  });

  /**
   * A window being dragged, a page stall: frames reach the screen late, but
   * the GPU drew each of them quickly, and a smaller picture would not bring
   * them sooner.
   */
  it('stays whole when frames arrive late but the GPU drew them quickly', () => {
    const ladder = auto();
    createPlayer(ladder)({ native: 8, seconds: 10, displayMs: 80 });
    expect(ladder.scale()).toBe(1);
  });
});

describe('Auto under 24 frames a second', () => {
  it('steps down only as far as it takes to hold 24, and holds there', () => {
    const ladder = auto();
    // Eighteen frames a second at the panel's size.
    const native = 1000 / 18;
    const played = createPlayer(ladder)({ native, seconds: 60, jitter: 0.05 });
    const settled = played.sizes[played.sizes.length - 1];
    // Down, once, and not before most of a second of slow frames.
    expect(settled).toBeLessThan(1);
    expect(changes(played.sizes)).toBe(1);
    const firstDown = played.sizes.findIndex((size) => size < 1);
    const slowMs = played.rates
      .slice(0, firstDown)
      .reduce((sum, rate) => sum + 1000 / rate, 0);
    expect(slowMs).toBeGreaterThanOrEqual(1000);
    // At 24 a second or more from there on.
    expect(
      Math.min(...played.rates.slice(firstDown + 1)),
    ).toBeGreaterThanOrEqual(SCENE_AUTO_MIN_FPS);
    // And no smaller than that needs: the rung above would not have held
    // 24 with the 0.9 margin a step aims for.
    expect(settled).toBe(0.77);
    expect(native * 0.85 ** 2).toBeGreaterThan(BUDGET * 0.9);
  });

  it('steps straight to the size that holds 24, for a scene far too heavy', () => {
    const ladder = auto();
    const played = createPlayer(ladder)({ native: 140, seconds: 20 });
    expect(changes(played.sizes)).toBe(1);
    const settled = ladder.scale();
    expect(140 * settled ** 2).toBeLessThanOrEqual(BUDGET * 0.9);
  });

  it('steps down on the pipeline and the gaps where the driver has no clock', () => {
    const ladder = auto();
    createPlayer(ladder)({ native: 1000 / 18, seconds: 10, noClock: true });
    expect(ladder.scale()).toBeLessThan(1);
    // The control: the pipeline full at 50 a second is not under 24.
    const keeping = auto();
    createPlayer(keeping)({ native: 20, seconds: 10, noClock: true });
    expect(keeping.scale()).toBe(1);
  });

  it('climbs back to the whole picture once there is room, and does not flap', () => {
    const ladder = auto();
    const play = createPlayer(ladder);
    play({ native: 1000 / 18, seconds: 10 });
    expect(ladder.scale()).toBeLessThan(1);
    const after = play({ native: 10, seconds: 10, jitter: 0.05 });
    expect(ladder.scale()).toBe(1);
    expect(
      after.sizes.every((size, at) => at === 0 || size >= after.sizes[at - 1]),
    ).toBe(true);
  });

  /** The control is the climb above, which is the same with no misses. */
  it('does not climb while frames still miss 24 now and then', () => {
    const ladder = auto();
    const play = createPlayer(ladder);
    play({ native: 1000 / 18, seconds: 10 });
    const lowered = ladder.scale();
    expect(lowered).toBeLessThan(1);
    const misses: Record<number, number> = {};
    for (let index = 0; index < 600; index += 10) {
      misses[index] = 60;
    }
    const after = play({ native: 10, seconds: 8, spikes: misses });
    expect(new Set(after.sizes)).toEqual(new Set([lowered]));
  });

  it('climbs past the panel to the supersampled size only with plenty of room', () => {
    const roomy = auto(2);
    createPlayer(roomy)({ native: 4, seconds: 10 });
    expect(roomy.scale()).toBe(2);
    // At 2x each way, 9 ms becomes 36: under 24 a second's budget but not
    // at 40 a second, so the panel's size stays.
    const tight = auto(2);
    createPlayer(tight)({ native: 9, seconds: 10 });
    expect(tight.scale()).toBe(1);
  });

  it('never pulses on the boundary, through a minute of wobble', () => {
    const ladder = auto();
    const played = createPlayer(ladder)({
      native: BUDGET * 1.02,
      seconds: 60,
      jitter: 0.08,
    });
    expect(changes(played.sizes)).toBeLessThanOrEqual(1);
  });
});

/**
 * A scene is told the size it settles at from its first frame, for the ones
 * that count what they draw by it (`sceneSizeAhead`, Neon City's windows).
 * What it is told is kept while it is on screen: whatever the ladder learns is
 * for the next time it is opened.
 */
describe('the size a scene is told it is drawn at', () => {
  /** Every size it was told while it ran, one entry for each change. */
  const told = (ladder: ICostLadder, passages: readonly IPassage[]) => {
    const play = createPlayer(ladder);
    const sizes = [ladder.settles()];
    passages.forEach((passage) =>
      Array.from({ length: Math.ceil(passage.seconds * 10) }).forEach(() => {
        play({ ...passage, seconds: 0.1 });
        if (ladder.settles() !== sizes[sizes.length - 1]) {
          sizes.push(ladder.settles());
        }
      }),
    );
    return sizes;
  };

  it('is the supersampled one from the first frame, with room for it', () => {
    const ladder = auto(2);
    expect(ladder.scale()).toBe(1);
    expect(told(ladder, [{ native: 4, seconds: 10 }])).toEqual([2]);
    expect(ladder.scale()).toBe(2);
    expect(ladder.judged()).toBeUndefined();
  });

  it('does not change on screen where the next size proves too much', () => {
    const ladder = auto(2);
    expect(told(ladder, [{ native: 9, seconds: 10 }])).toEqual([2]);
    expect(ladder.scale()).toBe(1);
    expect(ladder.judged()).toBe(1);
  });

  it('is the panel’s own from the first frame the next time, there', () => {
    const again = auto(2);
    again.resume(1, 1);
    expect(told(again, [{ native: 9, seconds: 10 }])).toEqual([1]);
    // And with room after all, sharper and not another picture.
    expect(told(again, [{ native: 2, seconds: 30 }])).toEqual([1]);
    expect(again.scale()).toBe(2);
    expect(again.judged()).toBeUndefined();
  });

  it('is not taken from a size it only had time to start at', () => {
    const again = auto(2);
    again.resume(1);
    expect(told(again, [{ native: 4, seconds: 10 }])).toEqual([2]);
  });

  it('is what it has under the panel’s size, for a scene far too heavy', () => {
    const ladder = auto(2);
    createPlayer(ladder)({ native: 90, seconds: 10 });
    expect(ladder.scale()).toBeLessThan(1);
    expect(ladder.settles()).toBe(ladder.scale());
  });

  it('holds through the climb of a scene nobody has watched', () => {
    const ladder = createWarmupLadder(2, SCENE_AUTO_FLOOR, SCENE_AUTO_MIN_FPS);
    expect(ladder.scale()).toBeLessThan(1);
    expect(told(ladder, [{ native: 4, seconds: 15 }])).toEqual([2]);
    expect(ladder.scale()).toBe(2);
  });
});

describe('Auto under a frame-rate cap', () => {
  it('does not read thirty a second as slow', () => {
    const ladder = auto();
    const played = createPlayer(ladder)({
      native: 30,
      seconds: 30,
      paceMs: 1000 / 30,
    });
    expect(new Set(played.sizes)).toEqual(new Set([1]));
    // The control: under the same cap, a scene that draws at 20 steps down.
    const slow = auto();
    createPlayer(slow)({ native: 50, seconds: 30, paceMs: 1000 / 30 });
    expect(slow.scale()).toBeLessThan(1);
  });

  it('judges a cap under 24 against the cap', () => {
    const ladder = auto();
    createPlayer(ladder)({ native: 60, seconds: 30, paceMs: 1000 / 15 });
    expect(ladder.scale()).toBe(1);
  });
});

describe('Auto beside the other qualities', () => {
  it('goes to the whole picture when the quality becomes Auto', () => {
    const ladder = displayRule();
    createPlayer(ladder)({ native: 1000 / 30, seconds: 10 });
    expect(ladder.scale()).toBeLessThan(1);
    ladder.refloor(SCENE_AUTO_FLOOR, SCENE_AUTO_MIN_FPS);
    expect(ladder.scale()).toBe(1);
    createPlayer(ladder)({ native: 1000 / 30, seconds: 10 });
    expect(ladder.scale()).toBe(1);
  });

  it('starts whole again whatever smaller size the program proved before', () => {
    const ladder = auto();
    ladder.resume(0.5);
    expect(ladder.scale()).toBe(1);
  });

  /**
   * A member's scene can be heavy enough to reset the display driver on its
   * first whole frame, so it still climbs from the bottom — to the panel's
   * size within a second, judged by Auto's 24.
   */
  it('climbs a scene nobody has watched to the whole picture within a second', () => {
    const ladder = createWarmupLadder(1, SCENE_AUTO_FLOOR, SCENE_AUTO_MIN_FPS);
    expect(ladder.scale()).toBe(SCENE_AUTO_FLOOR);
    const played = createPlayer(ladder)({ native: 1000 / 30, seconds: 5 });
    const whole = played.sizes.indexOf(1);
    expect(whole).toBeGreaterThan(0);
    const toWholeMs = played.rates
      .slice(0, whole)
      .reduce((sum, rate) => sum + 1000 / rate, 0);
    expect(toWholeMs).toBeLessThan(1000);
    expect(played.sizes.slice(whole).every((size) => size === 1)).toBe(true);
  });
});
