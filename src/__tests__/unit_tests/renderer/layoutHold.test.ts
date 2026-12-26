/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later

 * While a divider is dragged or a pane slides, what is drawn is stretched and
 * nothing is laid out; it is drawn once, when the last hold is let go (Ivan,
 * 2026-12-25: "make this super fast and smooth").
 */

import {
  areLayoutsHeld,
  holdLayouts,
  onLayoutsLetGo,
  releaseSheet,
  stretchSheet,
} from 'renderer/utils/layoutHold';

describe('holding what is drawn to its box', () => {
  it('measures once, when the last hold is let go, and a hold lets go once', () => {
    const measure = jest.fn();
    const stop = onLayoutsLetGo(measure);
    const hand = holdLayouts();
    const slide = holdLayouts();
    expect(areLayoutsHeld()).toBe(true);
    hand();
    hand();
    expect(areLayoutsHeld()).toBe(true);
    expect(measure).not.toHaveBeenCalled();
    slide();
    expect(areLayoutsHeld()).toBe(false);
    expect(measure).toHaveBeenCalledTimes(1);
    stop();
    holdLayouts()();
    expect(measure).toHaveBeenCalledTimes(1);
  });

  it('scales the sheet to the box from its corner, at the size it is drawn for, and puts it back', () => {
    const sheet = document.createElement('div');
    stretchSheet(
      sheet,
      { width: 800, height: 400 },
      { width: 1000, height: 300 },
    );
    expect(sheet.style.transform).toBe('scale(1.25, 0.75)');
    expect(sheet.style.transformOrigin).toBe('0 0');
    expect([sheet.style.width, sheet.style.height]).toEqual(['800px', '400px']);
    releaseSheet(sheet);
    expect(sheet.getAttribute('style') ?? '').toBe('');
  });

  it('leaves alone what has not been drawn yet, or a box of nothing', () => {
    const sheet = document.createElement('div');
    stretchSheet(sheet, { width: 0, height: 0 }, { width: 10, height: 10 });
    stretchSheet(sheet, { width: 10, height: 10 }, { width: 0, height: 10 });
    expect(sheet.style.transform).toBe('');
  });
});
