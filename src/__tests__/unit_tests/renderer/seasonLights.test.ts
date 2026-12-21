/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from 'common/lookPack';
import { DEFAULT_THEME } from 'renderer/store/defaultThemeKeys';
import {
  isLightsSeason,
  seasonLightsFor,
  setSeasonLights,
} from 'renderer/store/seasonLights';

const themed = (
  id: string,
  theme: Partial<NonNullable<ILookPack['theme']>> = {},
): ILookPack => ({
  id,
  kind: 'theme',
  version: 1,
  names: { en: id },
  pictures: {},
  theme: { shade: 75, ...theme },
});

const CHRISTMAS = new Date(2026, 11, 24, 20);
const BLUED_STEEL = themed(DEFAULT_THEME);

describe('the lights the default theme wears at Christmas', () => {
  afterEach(() => setSeasonLights(true));

  it.each([
    ['30 November', new Date(2026, 10, 30, 23, 59), false],
    ['1 December', new Date(2026, 11, 1), true],
    ['31 December', new Date(2026, 11, 31, 23, 59), true],
    ['6 January', new Date(2027, 0, 6, 23, 59), true],
    ['7 January', new Date(2027, 0, 7), false],
    ['6 July', new Date(2027, 6, 6), false],
  ])('on %s', (_day, now, isUp) => {
    expect(isLightsSeason(now)).toBe(isUp);
    expect(seasonLightsFor(BLUED_STEEL, now) !== undefined).toBe(isUp);
  });

  it('is a string over the window, on the graph and on the dialogs, and the hat', () => {
    const lights = seasonLightsFor(BLUED_STEEL, CHRISTMAS);
    expect(lights?.theme?.ornaments?.map(({ place }) => place)).toEqual([
      'outside-top',
      'graph-top',
      'dialog-top',
    ]);
    expect(lights?.theme?.pet?.accessory.spot).toBe('crown');
    // Every picture an ornament names came through the pack reader.
    lights?.theme?.ornaments?.forEach(({ picture, lights: lit = [] }) => {
      [picture, ...lit].forEach((name) =>
        expect(lights.pictures[name]).toMatch(/^data:image\/png;base64,/),
      );
      expect(lit).toHaveLength(2);
    });
  });

  it('leaves every other theme, and a window with none, as they are', () => {
    expect(seasonLightsFor(themed('jade-temple'), CHRISTMAS)).toBeUndefined();
    expect(seasonLightsFor(undefined, CHRISTMAS)).toBeUndefined();
  });

  it('gives way to ornaments the default theme brings of its own', () => {
    const dressed = themed(DEFAULT_THEME, {
      ornaments: [
        { place: 'pane-top', picture: 'snow', width: 240, height: 16 },
      ],
    });
    expect(seasonLightsFor(dressed, CHRISTMAS)).toBeUndefined();
  });

  it('goes when it is switched off, and comes back', () => {
    setSeasonLights(false);
    expect(seasonLightsFor(BLUED_STEEL, CHRISTMAS)).toBeUndefined();
    setSeasonLights(true);
    expect(seasonLightsFor(BLUED_STEEL, CHRISTMAS)).toBeDefined();
  });
});
