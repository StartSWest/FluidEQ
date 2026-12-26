/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DSP_DEFAULTS } from 'common/dsp/chain';
import {
  addUserPreset,
  findUserPreset,
  readUserPresets,
  saveUserPreset,
} from 'renderer/dsp/userPresets';

const { eq } = DSP_DEFAULTS;
const other = { ...eq, outputGainDb: -3 } as typeof eq;

beforeEach(() => localStorage.clear());

it('numbers a curve that comes in under a name already here', () => {
  const mine = saveUserPreset('Night', eq);
  const first = addUserPreset('night', other);
  const second = addUserPreset('Night', other);
  expect([first.name, second.name]).toEqual(['night (2)', 'Night (3)']);
  expect(new Set(readUserPresets().map((one) => one.id)).size).toBe(3);
  expect(findUserPreset(mine.id)?.name).toBe('Night');
});

it('still writes over it when the listener saves by that name', () => {
  const mine = saveUserPreset('Night', eq);
  const again = saveUserPreset('NIGHT', other);
  expect(again.id).toBe(mine.id);
  expect(readUserPresets()).toHaveLength(1);
});
