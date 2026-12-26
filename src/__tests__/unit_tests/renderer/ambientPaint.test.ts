/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The ambient layer's frame keeps every visualizer's box clear of its shapes,
 * out to whole device pixels, however the boxes lie.
 */

import type { IAmbientElement } from '../../../common/sceneAmbient';
import type { IAmbientDraw } from '../../../renderer/ambient/ambientField';
import { paintAmbient } from '../../../renderer/ambient/ambientPaint';

jest.mock('../../../renderer/ambient/ambientSprites', () => ({
  ambientSprite: () => ({ image: 'flake', extent: 12 }),
}));
jest.mock('../../../renderer/ambient/ambientShade', () => ({
  shadeOf: (image: string) => `shade of ${image}`,
}));

const recordingContext = () => {
  const cleared: Array<[number, number, number, number]> = [];
  const context = {
    setTransform: jest.fn(),
    clearRect: jest.fn((x: number, y: number, w: number, h: number) => {
      cleared.push([x, y, w, h]);
    }),
    save: jest.fn(),
    restore: jest.fn(),
    translate: jest.fn(),
    rotate: jest.fn(),
    scale: jest.fn(),
    drawImage: jest.fn(),
    globalAlpha: 1,
  };
  return { context, cleared };
};

const paint = (
  boxes: Array<{ left: number; top: number; width: number; height: number }>,
  ratio: number,
) => {
  const { context, cleared } = recordingContext();
  paintAmbient({
    context: context as unknown as CanvasRenderingContext2D,
    elements: [],
    placed: [],
    pictures: new Map(),
    ratio,
    width: 1000,
    height: 800,
    fade: 1,
    isShade: false,
    boxes,
  });
  // The first clear is the whole canvas, before anything is drawn.
  return cleared.slice(1);
};

it('wipes every visualizer’s box after drawing, overlapping or not', () => {
  expect(
    paint(
      [
        { left: 10, top: 20, width: 300, height: 100 },
        { left: 200, top: 50, width: 300, height: 100 },
      ],
      1,
    ),
  ).toEqual([
    [10, 20, 300, 100],
    [200, 50, 300, 100],
  ]);
});

it('wipes out to whole device pixels, so a box a fraction of a pixel wide keeps no sliver', () => {
  // 733.33 on the right, at a pixel ratio of 1.5: device pixels 150 to 1100.
  expect(
    paint([{ left: 100, top: 10.2, width: 633.33, height: 50 }], 1.5),
  ).toEqual([[150, 15, 950, 76]]);
});

it('wipes nothing more when no visualizer is on screen', () => {
  expect(paint([], 1)).toEqual([]);
});

it('draws every shape, a scene’s own pictures too, in its shade over a white window', () => {
  const drawnOver = (isShade: boolean) => {
    const { context } = recordingContext();
    const placed = (element: number, poses?: [number, number][]) =>
      ({
        element,
        alpha: 1,
        x: 5,
        y: 5,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        particle: { size: 10, colour: 0 },
        poses,
      }) as unknown as IAmbientDraw;
    paintAmbient({
      context: context as unknown as CanvasRenderingContext2D,
      elements: [
        { id: 'snow', shape: 'snow', colours: ['#ffffff'] },
        { id: 'owl', shape: 'picture', colours: ['#ffffff'] },
      ] as unknown as IAmbientElement[],
      placed: [placed(0), placed(1, [[0, 1]])],
      pictures: new Map([['owl', ['owl']]]) as never,
      ratio: 1,
      width: 100,
      height: 100,
      fade: 1,
      isShade,
      boxes: [],
    });
    return context.drawImage.mock.calls.map(([image]) => image);
  };
  expect(drawnOver(true)).toEqual(['shade of flake', 'shade of owl']);
  expect(drawnOver(false)).toEqual(['flake', 'owl']);
});
