/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A window theme puts on the graph's look it brings when it is worn (Ivan,
 * 2026-12-13: "windows theme needs to bring also standard viz with them so
 * the entire look comes with them"), under the theme's own Store id, so the
 * graph goes back to the look before it if the theme is ever gone. One this
 * app does not draw, or a theme that brings none, leaves the graph alone.
 */

import type { ILookPack } from 'common/lookPack';
import { setGraphLook } from 'renderer/utils/graphStyle';
import { ownedLookPack } from 'renderer/store/lookStoreState';
import { wearWindowTheme } from 'renderer/store/wornLooks';

jest.mock('renderer/utils/graphStyle', () => ({ setGraphLook: jest.fn() }));
jest.mock('renderer/store/lookStoreState', () => ({
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [] })),
  watchLookStore: jest.fn(() => () => {}),
}));
jest.mock('renderer/utils/theme', () => ({ setThemeShade: jest.fn() }));
jest.mock('renderer/utils/windowTint', () => ({
  setWindowTintColour: jest.fn(),
}));
jest.mock('renderer/utils/knobDesign', () => ({
  KNOB_DESIGNS: [],
  setKnobDesign: jest.fn(),
}));
jest.mock('renderer/utils/sliderHandle', () => ({
  SLIDER_HANDLES: [],
  setSliderHandle: jest.fn(),
}));

const theme = (graph?: ILookPack['graph']): ILookPack => ({
  id: 'walnut-study',
  kind: 'theme',
  version: 2,
  names: { en: 'Walnut study' },
  pictures: {},
  theme: { shade: 30, tint: '#c0803c' },
  ...(graph ? { graph } : {}),
});

const AFTERGLOW: NonNullable<ILookPack['graph']> = {
  style: 'afterglow',
  palette: 'level',
  stops: [
    { colour: '#5a3410', at: 0 },
    { colour: '#ffd9a0', at: 1 },
  ],
  tuning: { glow: 0.5 },
};

const wear = (pack: ILookPack) => {
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));
  wearWindowTheme(pack.id);
};

describe('a window theme worn with the graph look it brings', () => {
  beforeEach(() => {
    jest.mocked(setGraphLook).mockClear();
  });

  it('puts its graph look on, under the theme’s Store id', () => {
    wear(theme(AFTERGLOW));
    expect(setGraphLook).toHaveBeenCalledWith('store-look:walnut-study');
  });

  it('leaves the graph as it is when the form is one this app does not draw', () => {
    wear(theme({ ...AFTERGLOW, style: 'a-form-from-later' }));
    expect(setGraphLook).not.toHaveBeenCalled();
  });

  it('leaves the graph as it is when the theme brings none', () => {
    wear(theme());
    expect(setGraphLook).not.toHaveBeenCalled();
  });
});
