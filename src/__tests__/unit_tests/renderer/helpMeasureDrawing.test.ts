/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IHelpLiveFigure } from 'common/helpGuide';
import measureDrawing from 'renderer/help/live/measureDrawing';

const FIGURE = {
  live: 'made-up',
  width: 400,
  height: 300,
  still: 'help/made-up.png',
  controls: [{ target: '.control' }],
} as unknown as IHelpLiveFigure;

/** A box jsdom does not lay out: left, top, width, height. */
const placed = (
  element: Element,
  [left, top, width, height]: readonly [number, number, number, number],
) => {
  const right = left + width;
  const bottom = top + height;
  const rect = { left, top, width, height, right, bottom } as DOMRect;
  jest.spyOn(element, 'getBoundingClientRect').mockReturnValue(rect);
  return element;
};

/** A drawing with one control in a holder of the given style and box. */
const boxOf = (
  style: string,
  holder: readonly [number, number, number, number],
) => {
  const drawing = document.createElement('div');
  drawing.innerHTML = `<div class="holder" style="${style}"><i class="control"></i></div>`;
  document.body.replaceChildren(drawing);
  placed(drawing, [0, 0, 400, 300]);
  placed(drawing.children[0], holder);
  placed(drawing.children[0].children[0], [40, 50, 100, 80]);
  return measureDrawing(drawing, FIGURE)?.measure.boxes[0];
};

describe('a Help figure’s controls, measured', () => {
  it('cuts one to the holder that clips it, and drops one scrolled out of it', () => {
    expect(boxOf('overflow: hidden', [0, 0, 400, 100])).toEqual([
      40, 50, 100, 50,
    ]);
    expect(boxOf('overflow: hidden', [0, 0, 400, 40])).toBeUndefined();
  });

  it('is not cut by a holder with no box of its own, whatever its overflow', () => {
    expect(boxOf('display: contents; overflow: hidden', [0, 0, 0, 0])).toEqual([
      40, 50, 100, 80,
    ]);
  });
});
