/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A plate and a glass that say which side they are (`stageSides.ts`): on a
 * valve amplifier's dark glass a light window drew the graph in the colour of
 * its own ground, and on brushed metal a dark window wrote every figure in
 * near-white. Each case stands beside the one where the window's own inks
 * are kept, so a rule that turned everything round would fail here too.
 */

import { parseStagePlate } from 'common/lookPackStage';
import type { IPlate } from 'common/lookPack';
import { startGraphLoop } from 'renderer/dsp/graphLoop';
import { drawnInkOf, setStageSides } from 'renderer/store/stageSides';
import { windowTokensOn } from 'renderer/utils/sceneTintStore';
import { readTextInk, setThemeShade } from 'renderer/utils/theme';
import { luminance, parseCssColour, toLinear } from 'renderer/utils/oklab';
import { isLightWindow } from 'renderer/utils/windowSide';

const DARK_WINDOW = 20;
const LIGHT_WINDOW = 95;

const plate = (stage?: IPlate['stage']): IPlate => ({
  base: '#808080',
  panel: '#202020',
  inkMuted: '#101010',
  inkFaint: '#303030',
  edge: '#808080',
  skin: [],
  ...(stage ? { stage } : {}),
});

const skin = (stage?: IPlate['stage']) => ({
  dark: plate(stage),
  light: plate(stage),
});

const root = document.documentElement;
const sheet = () => document.getElementById('fluideq-stage-sides');
const lightOf = (colour: string) => {
  const parsed = parseCssColour(colour);
  return parsed ? luminance(parsed.rgb.map(toLinear)) : Number.NaN;
};

/** A canvas as the stylesheet leaves it on a part of `side`. */
const canvasOn = (side: string, faint: string) => {
  const canvas = document.createElement('canvas');
  canvas.style.setProperty('--drawn-on', side);
  canvas.style.setProperty('--text-faint', faint);
  document.body.append(canvas);
  return canvas;
};

afterEach(() => {
  setStageSides();
  document.body.replaceChildren();
  setThemeShade(DARK_WINDOW);
});

describe('a side, read from a pack', () => {
  it('keeps the two it knows and drops any other word', () => {
    const none = () => undefined;
    expect(
      parseStagePlate({ side: 'light', screenSide: 'dark' }, none),
    ).toEqual({ side: 'light', screenSide: 'dark' });
    expect(
      parseStagePlate(
        { side: 'sideways', screenSide: 'dark', silk: '#101010' },
        none,
      ),
    ).toEqual({ screenSide: 'dark', silk: '#101010' });
  });
});

describe('the tokens of a side', () => {
  it("are dark words on a light one and light words on a dark one, whichever the window's own is", () => {
    [DARK_WINDOW, LIGHT_WINDOW].forEach((shade) => {
      setThemeShade(shade);
      expect(isLightWindow()).toBe(shade === LIGHT_WINDOW);
      const light = windowTokensOn('light');
      const dark = windowTokensOn('dark');
      expect(lightOf(light['--text-primary'])).toBeLessThan(0.1);
      expect(lightOf(light['--surface-panel'])).toBeGreaterThan(0.6);
      expect(lightOf(dark['--text-primary'])).toBeGreaterThan(0.6);
      expect(lightOf(dark['--surface-panel'])).toBeLessThan(0.15);
    });
  });
});

describe("a worn skin's sides", () => {
  it('writes nothing for a skin that says none', () => {
    setThemeShade(DARK_WINDOW);
    setStageSides(skin({ silk: '#101010' }));
    expect(sheet()).toBeNull();
    expect(root.dataset.rackPlateSide).toBeUndefined();
    expect(drawnInkOf(canvasOn('light', '#123456'))).toBeUndefined();
  });

  it('says each side on the root, with the tokens of both, and takes them off again', () => {
    setThemeShade(DARK_WINDOW);
    setStageSides(skin({ side: 'light', screenSide: 'dark' }));
    expect(root.dataset.rackPlateSide).toBe('light');
    expect(root.dataset.rackScreenSide).toBe('dark');
    expect(sheet()?.textContent).toContain('--side-light-text-primary:');
    expect(sheet()?.textContent).toContain('--side-dark-text-primary:');
    setStageSides();
    expect(sheet()).toBeNull();
    expect(root.dataset.rackPlateSide).toBeUndefined();
    expect(root.dataset.rackScreenSide).toBeUndefined();
  });

  it("follows the window to its other side, by that side's plate", async () => {
    setThemeShade(DARK_WINDOW);
    setStageSides({ dark: plate(), light: plate({ screenSide: 'dark' }) });
    expect(root.dataset.rackScreenSide).toBeUndefined();
    setThemeShade(LIGHT_WINDOW);
    await Promise.resolve();
    expect(root.dataset.rackScreenSide).toBe('dark');
    setThemeShade(DARK_WINDOW);
    await Promise.resolve();
    expect(root.dataset.rackScreenSide).toBeUndefined();
  });
});

describe('a canvas on a side', () => {
  it("is drawn in what reached it, and in the window's own on the window's side", () => {
    setThemeShade(DARK_WINDOW);
    setStageSides(skin({ side: 'light', screenSide: 'dark' }));
    const ink = drawnInkOf(canvasOn('light', '#123456'));
    expect(ink?.isLight).toBe(true);
    expect(ink?.tokens['--text-faint']).toBe('#123456');
    expect(drawnInkOf(canvasOn('dark', '#123456'))).toBeUndefined();
    expect(drawnInkOf(canvasOn('', '#123456'))).toBeUndefined();
  });

  it('is painted in it by the loop every graph of the rack has', async () => {
    const frames: FrameRequestCallback[] = [];
    const request = jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((frame) => frames.push(frame));
    const runFrames = () => frames.splice(0).forEach((frame) => frame(0));
    setThemeShade(DARK_WINDOW);
    setStageSides(skin({ side: 'light' }));
    const canvas = canvasOn('light', '#123456');
    const inks: string[] = [];
    const told = startGraphLoop(() => inks.push(readTextInk()), {
      canvas: () => canvas,
    });
    const untold = startGraphLoop(() => inks.push(readTextInk()));
    runFrames();
    expect(inks[0]).toBe('#123456');
    expect(inks[1]).not.toBe('#123456');

    // At once, as a canvas that has just changed size is.
    told.paint();
    expect(inks[2]).toBe('#123456');

    // Nothing plays, so no engine asks for a frame: the skin taken off does,
    // of the loop that says what it draws and of no other.
    await Promise.resolve();
    runFrames();
    inks.length = 0;
    setStageSides();
    await Promise.resolve();
    expect(frames).toHaveLength(1);
    runFrames();
    expect(inks).toHaveLength(1);
    expect(inks[0]).not.toBe('#123456');
    told.stop();
    untold.stop();
    request.mockRestore();
  });
});
