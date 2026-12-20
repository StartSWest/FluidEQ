/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * A preset of the listener's remembers the short link it came by, or the one
 * it went out under, so its notes can show its stars (premium 0128). The id
 * is kept only when it is exactly an id: a hand-edited file cannot point a
 * preset's ratings at anything else, and a preset without one is unchanged.
 */

import { DSP_PRESETS } from '../../../common/dsp/presets';
import {
  readStoredUserPreset,
  readUserPresetList,
  toUserPresetStore,
} from '../../../common/userPresetsFile';

const pop = DSP_PRESETS.find((preset) => preset.id === 'pop');

const stored = (sharedId: unknown) => ({
  id: 'user-chain:abc',
  name: 'My Pop',
  settings: pop?.settings,
  sharedId,
});

describe('a kept preset and its short link', () => {
  it('keeps an id that is exactly an id, and writes it back', () => {
    const preset = readStoredUserPreset(stored('Ab3dE6gH'));
    expect(preset?.sharedId).toBe('Ab3dE6gH');
    const written = JSON.parse(toUserPresetStore(preset ? [preset] : []));
    expect(written.presets[0].sharedId).toBe('Ab3dE6gH');
  });

  it('drops anything else, and keeps the preset', () => {
    ['Ab3dE6g', 'Ab3dE6gHi', '../../etc', 'Ab3d E6g', 42, null].forEach(
      (bent) => {
        const preset = readStoredUserPreset(stored(bent));
        expect(preset?.name).toBe('My Pop');
        expect(preset).not.toHaveProperty('sharedId');
      },
    );
  });

  it('writes no field for a preset without one', () => {
    const [preset] = readUserPresetList([stored(undefined)]);
    expect(
      JSON.parse(toUserPresetStore([preset])).presets[0],
    ).not.toHaveProperty('sharedId');
  });
});
