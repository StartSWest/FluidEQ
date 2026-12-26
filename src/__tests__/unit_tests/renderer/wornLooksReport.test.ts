/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the window tells main it wears, for the server's record (premium
 * 0179): in each place, the Store look it DRAWS. A look still chosen but no
 * longer the account's, or one that brings nothing for that place, is the
 * app's own there; FluidEQ's own knob, handle and graph styles are nobody's
 * purchase and are told as none. Each "none" stands beside the same place
 * telling its look.
 */

import type { ILookPack } from 'common/lookPack';
import { INSTRUMENT_SCHEMA } from 'common/instrumentPack';
import { OWN_LOOKS_ONLY } from 'common/wornLooks';
import { wornLooksOf, type IWornChoices } from 'renderer/store/wornLooksReport';
import { controlsPack } from '../../utils/controlsPackKit';
import { packOf, rackFile } from '../../utils/lookPackKit';

const INKS = {
  stops: [
    { colour: '#FF3FD0', at: 1 },
    { colour: '#3fd8ff', at: 0 },
  ],
  light: '#fff2fb',
  unlit: '#2a1030',
  body: 0.3,
};
const METER = {
  safe: '#3cf07a',
  hot: '#ffc23a',
  over: '#ff9d4a',
  clip: '#ff4b3a',
  well: '#0b1a12',
  unlit: '#16301f',
};

/** A theme that brings its rack skin, its wave and its meter, and no knob or handle. */
const THEME = packOf(
  rackFile((file) => {
    file.id = 'walnut-study';
    file.kind = 'theme';
    file.theme = { shade: 30 };
    file.wave = {
      schema: INSTRUMENT_SCHEMA,
      style: 'ribbon',
      dark: INKS,
      light: INKS,
      glow: 14,
    };
    file.meter = {
      schema: INSTRUMENT_SCHEMA,
      style: 'leds',
      dark: METER,
      light: METER,
      glow: 6,
    };
  }),
);
/** A DSP skin alone. */
const SKIN = packOf(rackFile());
/** A knob and a handle. */
const KNOB = controlsPack('brass-knob');

const ownedOf =
  (packs: ILookPack[]) =>
  (id: string): ILookPack | undefined =>
    packs.find((pack) => pack.id === id);

const NOTHING_CHOSEN: IWornChoices = {
  theme: undefined,
  rack: undefined,
  graph: 'signal',
  wave: undefined,
  meter: undefined,
  slider: 'rect',
  knob: 'classic',
};

/** A theme worn as FluidEQ wears one: its id in every place it brings. */
const THEME_WORN: IWornChoices = {
  theme: 'walnut-study',
  rack: 'walnut-study',
  graph: 'store-look:walnut-study',
  wave: 'walnut-study',
  meter: 'walnut-study',
  slider: 'pack:brass-knob',
  knob: 'pack:brass-knob',
};

describe('what the window wears, as main is told', () => {
  it('tells each place’s Store look when the account has it', () => {
    expect(wornLooksOf(THEME_WORN, ownedOf([THEME, KNOB]))).toEqual({
      theme: 'walnut-study',
      rack: 'walnut-study',
      graph: 'walnut-study',
      wave: 'walnut-study',
      meter: 'walnut-study',
      slider: 'brass-knob',
      knob: 'brass-knob',
    });
  });

  it('tells none for a look still chosen that the account no longer has', () => {
    expect(wornLooksOf(THEME_WORN, ownedOf([]))).toEqual(OWN_LOOKS_ONLY);
    expect(wornLooksOf(THEME_WORN, ownedOf([KNOB]))).toEqual({
      ...OWN_LOOKS_ONLY,
      slider: 'brass-knob',
      knob: 'brass-knob',
    });
  });

  it('tells none for FluidEQ’s own knob, handle, graph style and plain cards', () => {
    expect(wornLooksOf(NOTHING_CHOSEN, ownedOf([THEME, KNOB, SKIN]))).toEqual(
      OWN_LOOKS_ONLY,
    );
  });

  it('tells none where the look chosen brings nothing for that place', () => {
    // A DSP skin alone is no theme, wave or meter; a theme brings no knob.
    const misplaced: IWornChoices = {
      ...NOTHING_CHOSEN,
      theme: 'test-skin',
      rack: 'test-skin',
      wave: 'test-skin',
      meter: 'test-skin',
      knob: 'pack:walnut-study',
      slider: 'pack:walnut-study',
    };
    expect(wornLooksOf(misplaced, ownedOf([THEME, SKIN]))).toEqual({
      ...OWN_LOOKS_ONLY,
      rack: 'test-skin',
    });
  });
});
