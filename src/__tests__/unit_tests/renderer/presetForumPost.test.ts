/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * A preset of the listener's remembers its post on the forum: the one it came
 * from, or the one they posted it as, and whether they took it out. Read back
 * only when every part is what the app writes, so a hand-edited file cannot
 * make somebody else's post look like the listener's; and the fingerprint of
 * its sound is the same for the same code, and another for another.
 */

import { DSP_PRESETS } from '../../../common/dsp/presets';
import {
  presetSound,
  readPresetForumPost,
  readStoredUserPreset,
  toUserPresetStore,
} from '../../../common/userPresetsFile';

const pop = DSP_PRESETS.find((preset) => preset.id === 'pop');

const stored = (forumPost: unknown) => ({
  id: 'user-chain:abc',
  name: 'My Pop',
  settings: pop?.settings,
  forumPost,
});

describe('a kept preset and its forum post', () => {
  it('keeps a post that is exactly what the app writes, and writes it back', () => {
    const forumPost = { post: 41, own: true, sound: '0a1b2c3d', out: true };
    const preset = readStoredUserPreset(stored(forumPost));
    expect(preset?.forumPost).toEqual(forumPost);
    const written = JSON.parse(toUserPresetStore(preset ? [preset] : []));
    expect(written.presets[0].forumPost).toEqual(forumPost);
  });

  it('drops a bent post and keeps the preset', () => {
    [
      { post: 0, own: true },
      { post: 1.5, own: false },
      { post: '41', own: true },
      { post: 41 },
      { post: 41, own: 'yes' },
      null,
      42,
    ].forEach((bent) => {
      const preset = readStoredUserPreset(stored(bent));
      expect(preset?.name).toBe('My Pop');
      expect(preset).not.toHaveProperty('forumPost');
    });
  });

  it('keeps the post and drops only a bent fingerprint or a bent out', () => {
    expect(
      readPresetForumPost({ post: 41, own: false, sound: 'ZZZ', out: 'no' }),
    ).toEqual({ post: 41, own: false });
  });

  it('writes no field for a preset without one', () => {
    const preset = readStoredUserPreset(stored(undefined));
    expect(
      JSON.parse(toUserPresetStore(preset ? [preset] : [])).presets[0],
    ).not.toHaveProperty('forumPost');
  });
});

describe('the fingerprint of a sound', () => {
  it('is eight hex digits, the same for the same code', () => {
    const code = `FQP1.${'Ab3_-x'.repeat(10)}`;
    expect(presetSound(code)).toMatch(/^[0-9a-f]{8}$/);
    expect(presetSound(code)).toBe(presetSound(`${code}`));
    // FNV-1a's published values, so a kept fingerprint means the same thing
    // in every FluidEQ that reads it.
    expect(presetSound('')).toBe('811c9dc5');
    expect(presetSound('a')).toBe('e40c292c');
  });

  it('POSITIVE CONTROL: tells two codes one letter apart', () => {
    expect(presetSound('FQP1.AAAAAAAAAA')).not.toBe(
      presetSound('FQP1.AAAAAAAAAB'),
    );
  });
});
