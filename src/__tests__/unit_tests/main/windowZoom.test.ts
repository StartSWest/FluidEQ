/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A small screen's window is drawn smaller, so it has the room of a 2K one
 * (Ivan, 2026-12-10: "on Mac all looks too big and no room for the UI"), and
 * a 2K one's is left exactly as it was ("don't touch the 2K version"). A
 * larger one's is drawn larger, to the same room ("prepared for 4K so it
 * looks like 100%", 2026-12-22). The listener's own zoom rides on top,
 * wherever the window goes.
 */

import type { BrowserWindow } from 'electron';
import type { TWindowMode } from '../../../common/windowMode';

let mockDisplayWidth = 2560;
let mockDisplayHeight = 1440;
jest.mock('electron', () => ({
  screen: {
    getDisplayMatching: () => ({
      bounds: { width: mockDisplayWidth, height: mockDisplayHeight },
    }),
  },
}));

// eslint-disable-next-line import/first -- the mock above must be in place first
import { createWindowZoom, ZOOM_RULE } from '../../../main/windowZoom';
// eslint-disable-next-line import/first -- after the mock, like the rest
import {
  levelOfZoomStep,
  nearestZoomStep,
  ZOOM_STEPS,
} from '../../../common/windowZoomSteps';
// eslint-disable-next-line import/first -- after the mock, like the rest
import {
  LARGEST_SCREEN_SCALE,
  ROOMY_SCREEN_WIDTH,
  screenScaleFor,
  SMALLEST_SCREEN_SCALE,
} from '../../../common/screenScale';

const windowAt = (startLevel = 0) => {
  let level = startLevel;
  const setZoomLevel = jest.fn((next: number) => {
    level = next;
  });
  const win = {
    isDestroyed: () => false,
    getBounds: () => ({ x: 0, y: 0, width: 1280, height: 900 }),
    webContents: {
      isDestroyed: () => false,
      getZoomLevel: () => level,
      setZoomLevel,
    },
  } as unknown as BrowserWindow;
  return { win, setZoomLevel, factor: () => 1.2 ** level };
};

describe('how large a screen draws the app', () => {
  it.each([
    [1707, 960],
    [1920, 1080],
    [2560, 1440],
    [2560, 1600],
    [3440, 1440],
    [5120, 1440],
    [ROOMY_SCREEN_WIDTH, 956],
  ])('leaves a %i by %i screen alone', (width, height) =>
    expect(screenScaleFor(width, height)).toBe(1),
  );

  it.each([
    [3840, 2160],
    [3072, 1728],
    [3840, 1600],
    [5120, 2880],
  ])(
    'draws a %i by %i screen larger, to the room of a 2K one at least',
    (width, height) => {
      const scale = screenScaleFor(width, height);
      expect(scale).toBeGreaterThan(1);
      expect(scale).toBeLessThanOrEqual(LARGEST_SCREEN_SCALE);
      expect(width / scale).toBeGreaterThanOrEqual(2560 - 1e-6);
      expect(height / scale).toBeGreaterThanOrEqual(1440 - 1e-6);
    },
  );

  it('gives a 4K screen exactly a 2K one’s window', () => {
    expect(3840 / screenScaleFor(3840, 2160)).toBeCloseTo(2560);
    expect(2160 / screenScaleFor(3840, 2160)).toBeCloseTo(1440);
  });

  it.each([1280, 1366, 1440, 1512, 1536, 1600])(
    'draws a %i-wide screen smaller, and never under the least',
    (width) => {
      const scale = screenScaleFor(width);
      expect(scale).toBeLessThan(1);
      expect(scale).toBeGreaterThanOrEqual(SMALLEST_SCREEN_SCALE);
    },
  );

  it('gives a laptop the room of the screen it was laid out for', () => {
    expect(1440 / screenScaleFor(1440)).toBeCloseTo(ROOMY_SCREEN_WIDTH);
  });

  it('draws a screen nobody can say the width of as it always did', () => {
    expect(screenScaleFor(0)).toBe(1);
    expect(screenScaleFor(NaN)).toBe(1);
  });
});

describe('the window on its screen', () => {
  let mode: TWindowMode = 'app';
  beforeEach(() => {
    mode = 'app';
    mockDisplayWidth = 2560;
    mockDisplayHeight = 1440;
  });

  it('draws the app larger on a 4K screen, and as before back on a 2K one', () => {
    mockDisplayWidth = 3840;
    mockDisplayHeight = 2160;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1.5);
    expect(zoom.step()).toBe(100);
    mockDisplayWidth = 2560;
    mockDisplayHeight = 1440;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1);
  });

  it('never adds the screen’s size to a zoom chosen because it was tiny', () => {
    mockDisplayWidth = 3840;
    mockDisplayHeight = 2160;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    // Written down before this rule: 150%, which is what the screen gives now.
    zoom.restore(levelOfZoomStep(150), undefined);
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1.5);
    expect(zoom.step()).toBe(100);
    // Once only: chosen again, it is theirs, and stays theirs next launch.
    zoom.choose(win, 150);
    expect(factor()).toBeCloseTo(2.25);
    const next = createWindowZoom(() => mode);
    next.restore(zoom.own(), ZOOM_RULE);
    next.apply(win);
    expect(factor()).toBeCloseTo(2.25);
  });

  it('keeps a zoom chosen to be small, and one at the screen’s own size', () => {
    mockDisplayWidth = 3840;
    mockDisplayHeight = 2160;
    ([75, 100] as const).forEach((step) => {
      const { win } = windowAt();
      const zoom = createWindowZoom(() => mode);
      zoom.restore(levelOfZoomStep(step), undefined);
      zoom.apply(win);
      expect(zoom.step()).toBe(step);
    });
  });

  it('never touches the zoom on a 2K screen', () => {
    const { win, setZoomLevel } = windowAt();
    expect(createWindowZoom(() => mode).apply(win)).toBe(false);
    expect(setZoomLevel).not.toHaveBeenCalled();
  });

  it('keeps a zoom left from before, on a 2K screen, at its nearest size', () => {
    // Level 1 of Chromium's ramp is 120%: the nearest named size is 125%.
    const { win, factor } = windowAt(1);
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1.25);
    expect(zoom.step()).toBe(125);
  });

  it('scales the app on a laptop, and not twice over a zoom left there', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt(-1);
    const zoom = createWindowZoom(() => mode);
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
    expect(zoom.apply(win)).toBe(false);
  });

  it('follows the window from a laptop to a monitor and back', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    mockDisplayWidth = 2560;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1);
    mockDisplayWidth = 1440;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
  });

  it('carries the listener own zoom across screens, and 0 is the screen own size', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(zoom.press(win, 'in')).toBe(true);
    expect(factor()).toBeCloseTo((1440 / ROOMY_SCREEN_WIDTH) * 1.25);
    mockDisplayWidth = 2560;
    zoom.apply(win);
    expect(factor()).toBeCloseTo(1.25);
    mockDisplayWidth = 1440;
    expect(zoom.press(win, 'reset')).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
    expect(zoom.press(win, 'reset')).toBe(false);
  });

  it('restores the listener own zoom over the screen', () => {
    mockDisplayWidth = 1440;
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.restore(levelOfZoomStep(150), undefined);
    zoom.apply(win);
    expect(factor()).toBeCloseTo((1440 / ROOMY_SCREEN_WIDTH) * 1.5);
  });

  it('leaves the Compact player at its own size on any screen', () => {
    mockDisplayWidth = 1440;
    mode = 'player';
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => mode);
    zoom.apply(win);
    expect(factor()).toBe(1);
    mode = 'app';
    expect(zoom.apply(win)).toBe(true);
    expect(factor()).toBeCloseTo(1440 / ROOMY_SCREEN_WIDTH);
  });
});

/**
 * The listener's own zoom is one of four named sizes (Ivan, 2026-12-16:
 * "never continuely zoom ... 75% 100% 125% 150%"): the keys move between
 * them, the main menu's Look column chooses one, and a zoom from before lands
 * on the nearest.
 */
describe('the window zoom on its named sizes', () => {
  const at2K = () => {
    mockDisplayWidth = 2560;
    const made = windowAt();
    const zoom = createWindowZoom(() => 'app');
    zoom.apply(made.win);
    return { ...made, zoom };
  };

  it('walks the keys through 75, 100, 125 and 150%, and stops at both ends', () => {
    const { win, factor, zoom } = at2K();
    const seen: number[] = [];
    zoom.press(win, 'out');
    seen.push(zoom.step());
    expect(zoom.press(win, 'out')).toBe(false);
    [1, 2, 3].forEach(() => {
      zoom.press(win, 'in');
      seen.push(zoom.step());
    });
    expect(seen).toEqual([...ZOOM_STEPS]);
    expect(factor()).toBeCloseTo(1.5);
    expect(zoom.press(win, 'in')).toBe(false);
    zoom.press(win, 'reset');
    expect(zoom.step()).toBe(100);
    expect(factor()).toBeCloseTo(1);
  });

  it('takes a size chosen in the menu, on the same zoom the keys move', () => {
    const { win, factor, zoom } = at2K();
    expect(zoom.choose(win, 75)).toBe(true);
    expect(factor()).toBeCloseTo(0.75);
    expect(zoom.choose(win, 75)).toBe(false);
    zoom.press(win, 'in');
    expect(zoom.step()).toBe(100);
  });

  it('lands a zoom from before on the nearest size', () => {
    // The old ramp's ends and a half step between: 58%, 207% and 110%.
    expect(nearestZoomStep(-3)).toBe(75);
    expect(nearestZoomStep(4)).toBe(150);
    expect(nearestZoomStep(0.5)).toBe(100);
    expect(nearestZoomStep(Number.NaN)).toBe(100);
    const { win, factor } = windowAt();
    const zoom = createWindowZoom(() => 'app');
    zoom.restore(1.5, ZOOM_RULE);
    zoom.apply(win);
    expect(zoom.step()).toBe(125);
    expect(factor()).toBeCloseTo(1.25);
  });
});
