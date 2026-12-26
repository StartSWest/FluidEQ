/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * The wave and the meter the window wears (Ivan, 2026-12-14: "put the meter
 * and top wave in the store"): a pack's recipe is drawn only while the
 * account has the pack, and the instrument's own style comes back the
 * moment it does not. A theme puts on the wave and meter it brings and
 * takes off only those still on.
 */

import type { ILookPack } from 'common/lookPack';
import type { IMeterRecipe, IWaveRecipe } from 'common/instrumentPack';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import {
  takeOffInstrumentWhereWorn,
  wearInstrument,
  wornMeter,
  wornWave,
} from 'renderer/store/wornInstruments';

jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  watchLookStore: jest.fn(() => () => {}),
}));

/** What the module watches the account's packs with, as the store would ring it. */
const storeChanged = () =>
  jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());

const WAVE: IWaveRecipe = {
  style: 'ribbon',
  dark: {
    stops: [
      { colour: '#3fd8ff', at: 0 },
      { colour: '#ff3fd0', at: 1 },
    ],
    light: '#ffffff',
    unlit: '#202020',
    body: 0.2,
  },
  light: {
    stops: [
      { colour: '#0a6f8a', at: 0 },
      { colour: '#9a1c78', at: 1 },
    ],
    light: '#101010',
    unlit: '#d0d0d0',
    body: 0.4,
  },
  glow: 10,
};

const INKS = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};
const METER: IMeterRecipe = { style: 'leds', dark: INKS, light: INKS, glow: 0 };

const pack = (id: string, extra: Partial<ILookPack>): ILookPack => ({
  id,
  kind: 'wave',
  version: 1,
  names: { en: id },
  pictures: {},
  ...extra,
});

let owned: Record<string, ILookPack>;

beforeEach(() => {
  owned = {
    neon: pack('neon', { wave: WAVE }),
    leds: pack('leds', { kind: 'meter', meter: METER }),
    synthwave: pack('synthwave', { kind: 'theme', wave: WAVE, meter: METER }),
  };
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === undefined ? undefined : owned[id]));
  wearInstrument('wave', undefined);
  wearInstrument('meter', undefined);
});

describe('the worn wave and meter', () => {
  it('draw the pack worn, with its names, and their own style with none', () => {
    expect(wornWave()).toBeUndefined();
    wearInstrument('wave', 'neon');
    wearInstrument('meter', 'leds');
    // Its pictures and its name and version travel with it: the art's
    // pictures are decoded once per pack (`artImages.ts`).
    expect(wornWave()).toEqual({
      recipe: WAVE,
      names: { en: 'neon' },
      pictures: {},
      pack: 'neon@1',
    });
    expect(wornMeter()?.recipe).toBe(METER);
    wearInstrument('wave', undefined);
    expect(wornWave()).toBeUndefined();
    expect(window.localStorage.getItem('fluideq.wornWave')).toBeNull();
  });

  it('stop drawing the moment the account does not have the pack, and come back with it', () => {
    wearInstrument('wave', 'neon');
    const { neon } = owned;
    delete owned.neon;
    storeChanged();
    expect(wornWave()).toBeUndefined();
    // Kept, not forgotten: the look returns with the account.
    expect(window.localStorage.getItem('fluideq.wornWave')).toBe('neon');
    owned.neon = neon;
    storeChanged();
    expect(wornWave()?.recipe).toBe(WAVE);
  });

  it('keep one object while nothing changed, so a snapshot holds still', () => {
    wearInstrument('wave', 'neon');
    const first = wornWave();
    storeChanged();
    expect(wornWave()).toBe(first);
  });

  it('come off with a theme only where the theme still has them on', () => {
    wearInstrument('wave', 'synthwave');
    wearInstrument('meter', 'synthwave');
    // A meter chosen since the theme is that choice now, and stays.
    wearInstrument('meter', 'leds');
    takeOffInstrumentWhereWorn('wave', 'synthwave');
    takeOffInstrumentWhereWorn('meter', 'synthwave');
    expect(wornWave()).toBeUndefined();
    expect(wornMeter()?.recipe).toBe(METER);
    expect(window.localStorage.getItem('fluideq.wornMeter')).toBe('leds');
  });
});
