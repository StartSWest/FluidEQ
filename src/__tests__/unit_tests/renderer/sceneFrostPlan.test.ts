/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * How a pane of glass over a scene is frosted by the scene itself
 * (`frostPlan`, `sceneFrost.ts`): where on the canvas, at how few pixels, and
 * how much blur is left to do there. The passes that draw it need WebGL,
 * which jsdom has none of; they were compared in Chrome with the
 * `backdrop-filter` they stand in for.
 */

import {
  frostPlan,
  type ISceneFrostPane,
} from '../../../renderer/graph/sceneFrost';

const pane = (
  rect: ISceneFrostPane['rect'],
  blur: number,
): ISceneFrostPane => ({ rect, blur, saturate: 1.15 });

/** The blur a plan comes to on the canvas: the halvings' own and the rest. */
const wholeBlur = (canvasWidth: number, canvasHeight: number, blur: number) => {
  const plan = frostPlan(pane([0, 0, 1, 1], blur), canvasWidth, canvasHeight);
  if (!plan) {
    throw new Error('nothing to frost');
  }
  const scale = Math.round(plan.width / plan.sizes[plan.sizes.length - 1][0]);
  return Math.sqrt((plan.sigma * scale) ** 2 + (scale * scale - 1) / 4);
};

it('counts a pane from the canvas’s foot, as WebGL does', () => {
  // The upper tenth of a canvas 800 tall is its rows 720 to 800.
  expect(frostPlan(pane([0, 0, 1, 0.1], 0.03), 400, 800)).toMatchObject({
    x: 0,
    y: 720,
    width: 400,
    height: 80,
  });
  expect(frostPlan(pane([0.25, 0.5, 0.75, 1], 0.03), 400, 800)).toMatchObject({
    x: 100,
    y: 0,
    width: 200,
    height: 400,
  });
});

it('blurs a picture a fraction of the pane’s size, however wide the blur', () => {
  const wide = frostPlan(pane([0, 0, 1, 1], 24 / 800), 480, 800);
  // 24 pixels of blur: three halvings, and a few pixels left to blur.
  expect(wide?.sizes).toEqual([
    [240, 400],
    [120, 200],
    [60, 100],
  ]);
  expect(wide?.sigma).toBeLessThan(3.1);
  // Control: a blur of two pixels is not worth a smaller picture.
  expect(frostPlan(pane([0, 0, 1, 1], 2 / 800), 480, 800)?.sizes).toEqual([
    [480, 800],
  ]);
});

it('comes to the blur asked for, with what halving already blurs taken off', () => {
  [2, 6, 12, 24, 48].forEach((blur) => {
    expect(wholeBlur(1600, 1600, blur / 1600)).toBeCloseTo(blur, 1);
  });
});

it('keeps a pane on the canvas and at least a pixel in every picture', () => {
  expect(frostPlan(pane([-0.2, -0.2, 1.3, 1.4], 0.03), 300, 600)).toMatchObject(
    { x: 0, y: 0, width: 300, height: 600 },
  );
  const thin = frostPlan(pane([0, 0, 1, 0.005], 0.06), 400, 800);
  expect(thin?.sizes.every(([w, h]) => w >= 1 && h >= 1)).toBe(true);
});

it('has nothing to do for a pane with no size or no blur', () => {
  expect(frostPlan(pane([0, 0.5, 1, 0.5], 0.03), 400, 800)).toBeUndefined();
  expect(frostPlan(pane([0.6, 0, 0.4, 1], 0.03), 400, 800)).toBeUndefined();
  expect(frostPlan(pane([0, 0, 1, 1], 0), 400, 800)).toBeUndefined();
  expect(frostPlan(pane([0, 0, 1, 1], Number.NaN), 400, 800)).toBeUndefined();
});
