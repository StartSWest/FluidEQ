/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the Preset chip does to its preset's rack, and what it puts back
 * (Ivan, 2026-12-14: "silencing a preset curve needs to really turn off and
 * on the dsp"): the rack it took, as it was, and never one the listener had
 * switched off themselves.
 */
import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import { dspPresetSettings } from 'common/dsp/presets';
import type { IAudioDevice } from 'common/constants';
import type { IEqualizerSnapshot } from 'common/outputSettings';
import {
  forgetRackTakenWithPreset,
  keepHeldRackWithPreset,
  RACK_OFF_WITH_PRESET_KEY,
  returnRackWithPreset,
  takeRackWithPreset,
} from 'renderer/dsp/presetRackWithChip';
import { rackHeldForApo } from 'renderer/dsp/rackHeldForApo';
import { applyDspSettings, readDspSettings } from 'renderer/dsp/store';
import { updateOutputEditor } from 'renderer/utils/outputEditor';

jest.mock('renderer/dsp/systemChain', () => ({
  sendSystemDspChain: jest.fn(),
}));

const GAMING = dspPresetSettings('gaming', DSP_DEFAULTS) as IDspSettings;
const press = {
  outputId: 'headset',
  presetId: 'gaming',
  engine: 'fluid' as const,
};
const back = { ...press, holdsForApo: true };

const output = (id: string): IAudioDevice => ({
  id,
  name: id,
  guid: `{${id}}`,
  isDefault: true,
  isActive: true,
});
/** The output whose rack the store holds: each has its own. */
const editing = (id: string) =>
  updateOutputEditor({
    outputEditor: { device: output(id), generation: 1 },
    playbackOutput: output(id),
  } as IEqualizerSnapshot);

beforeEach(() => {
  localStorage.clear();
  editing('headset');
  applyDspSettings(GAMING);
});

it('takes the rack out with the preset and brings it back as it was', () => {
  // An edit of the listener's own, which a preset picked again would lose.
  const driveDb = GAMING.maximizer.driveDb === 2 ? 3 : 2;
  const edited = { ...GAMING, maximizer: { ...GAMING.maximizer, driveDb } };
  applyDspSettings(edited);
  expect(readDspSettings().maximizer.driveDb).toBe(driveDb);

  takeRackWithPreset(press);
  expect(readDspSettings()).toEqual({ ...edited, enabled: false });

  returnRackWithPreset(back);
  expect(readDspSettings()).toEqual(edited);
  // Returned once: nothing is left written down.
  expect(localStorage.getItem(RACK_OFF_WITH_PRESET_KEY)).toBe('{}');
});

it('never switches on a rack the listener had switched off themselves', () => {
  applyDspSettings({ ...GAMING, enabled: false });
  takeRackWithPreset(press);
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(false);
});

it('returns nothing once the rack’s own switch was pressed', () => {
  takeRackWithPreset(press);
  // The DSP page's switch: on, and off again, by hand.
  applyDspSettings({ ...GAMING, enabled: false });
  forgetRackTakenWithPreset('headset');
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(false);
});

it('keeps what it took while the rack is still out, however the curve woke', () => {
  takeRackWithPreset(press);
  // The curve woke some other way and the chip silenced it again: the rack
  // is already off, and is still the chip's to return.
  takeRackWithPreset(press);
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(true);
});

it('returns a rack only to the chip of the preset that took it', () => {
  takeRackWithPreset(press);
  returnRackWithPreset({ ...back, presetId: 'movie' });
  expect(readDspSettings().enabled).toBe(false);
  // And that press spent it: the first preset's chip has nothing left.
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(false);
});

it('keeps each output’s rack apart', () => {
  takeRackWithPreset(press);
  editing('speakers');
  applyDspSettings({ ...GAMING, enabled: false });
  returnRackWithPreset({ ...back, outputId: 'speakers' });
  expect(readDspSettings().enabled).toBe(false);

  editing('headset');
  applyDspSettings({ ...GAMING, enabled: false });
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(true);
});

describe('across a switch of engine', () => {
  it('holds a rack taken under the FluidEQ Engine instead of switching it on under Equalizer APO', () => {
    takeRackWithPreset(press);
    returnRackWithPreset({ ...back, engine: 'apo' });
    expect(readDspSettings().enabled).toBe(false);
    expect(rackHeldForApo()).toBe('gaming');
  });

  it('holds nothing for an output the hold does not speak for', () => {
    takeRackWithPreset(press);
    returnRackWithPreset({ ...back, engine: 'apo', holdsForApo: false });
    expect(readDspSettings().enabled).toBe(false);
    expect(rackHeldForApo()).toBeUndefined();
  });

  it('switches back on a rack that was on by hand under Equalizer APO', () => {
    takeRackWithPreset({ ...press, engine: 'apo' });
    returnRackWithPreset({ ...back, engine: 'apo' });
    expect(readDspSettings().enabled).toBe(true);
    expect(rackHeldForApo()).toBeUndefined();
  });

  it('brings a rack Equalizer APO was holding back whole, Game mode and all', () => {
    // As the hold leaves it: off, and without what APO cannot use.
    applyDspSettings({ ...GAMING, enabled: false, gameMode: false });
    keepHeldRackWithPreset('headset', 'gaming');
    returnRackWithPreset(back);
    expect(readDspSettings()).toEqual(GAMING);
  });
});

it('reads nothing out of a store somebody else wrote', () => {
  localStorage.setItem(RACK_OFF_WITH_PRESET_KEY, '["headset"]');
  applyDspSettings({ ...GAMING, enabled: false });
  returnRackWithPreset(back);
  expect(readDspSettings().enabled).toBe(false);
});
