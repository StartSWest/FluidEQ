/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
/** @jest-environment node */

import fs from 'fs';
import os from 'os';
import path from 'path';
import { FilterTypeEnum, type IPresetV2 } from '../../../common/constants';
import { flushPendingWrites } from '../../../main/asyncWriter';
import restoreDamagedProfiles from '../../../main/damagedProfiles';
import { getDefaultDeviceProfileSettings } from '../../../main/deviceProfileSettings';
import { getStateForAudioDevice } from '../../../main/deviceProfiles';
import { savePresetBaseline } from '../../../main/flush';

jest.mock('electron-log', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

/** An output whose profile a power cut left unreadable. */

const NAME = 'My tuning';
const tuning = (gain: number): IPresetV2 => ({
  preAmp: -6,
  filters: {
    bass: {
      id: 'bass',
      frequency: 80,
      gain,
      quality: 0.8,
      type: FilterTypeEnum.PK,
    },
  },
});
let root = '';
const live = () => path.join(root, 'presets');
const saved = () => path.join(root, 'saved');
const file = () => path.join(live(), NAME);
const settings = () => ({
  ...getDefaultDeviceProfileSettings(),
  assignments: {
    speakers: {
      deviceId: 'speakers',
      deviceName: 'Speakers',
      deviceGuid: '{SP}',
      presetName: NAME,
    },
  },
});
const restore = async () => {
  const names = restoreDamagedProfiles(settings(), live, saved);
  await flushPendingWrites();
  return names;
};
const gain = () =>
  getStateForAudioDevice(settings(), 'speakers', live).filters.bass?.gain;

beforeEach(async () => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-damaged-'));
  fs.mkdirSync(live());
  await savePresetBaseline(NAME, tuning(4), saved());
});
afterEach(async () => {
  await flushPendingWrites();
  fs.rmSync(root, { recursive: true, force: true });
});

it.each([
  ['zeros', Buffer.alloc(200)],
  ['half of it', Buffer.from(JSON.stringify(tuning(5)).slice(0, 60))],
])('plays the copy saved last: %s', async (_name, bytes) => {
  fs.writeFileSync(file(), bytes);
  // Control: without it the output opens flat.
  expect(gain()).toBeUndefined();
  expect(await restore()).toEqual([NAME]);
  expect(gain()).toBe(4);
});

it('leaves a whole profile, and one with no saved copy', async () => {
  fs.writeFileSync(file(), JSON.stringify(tuning(5)));
  expect(await restore()).toEqual([]);
  expect(gain()).toBe(5);

  // Whole, and from a FluidEQ that writes what this one cannot read.
  const newer = JSON.stringify({ version: 9, later: true });
  fs.writeFileSync(file(), newer);
  expect(await restore()).toEqual([]);
  expect(fs.readFileSync(file(), 'utf8')).toBe(newer);

  fs.rmSync(saved(), { recursive: true });
  fs.writeFileSync(file(), Buffer.alloc(200));
  expect(await restore()).toEqual([]);
});
