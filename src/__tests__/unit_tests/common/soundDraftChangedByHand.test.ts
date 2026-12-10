/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A draft the member then tuned by hand is still the chat's draft: it is
 * what plays, and it is known to be theirs.
 */
import { DSP_DEFAULTS } from 'common/dsp/chain';
import { editedRack } from 'common/dsp/rackEdited';
import {
  SOUND_DRAFT_ID,
  isSoundDraftChanged,
  playsSoundDraft,
} from 'common/soundChat/soundChat';

describe('the draft with the member’s hand on it', () => {
  const draft = { ...DSP_DEFAULTS, enabled: true, presetId: SOUND_DRAFT_ID };

  it('is the draft playing, and not yet changed, as the chat put it on', () => {
    expect(playsSoundDraft(draft)).toBe(true);
    expect(isSoundDraftChanged(draft)).toBe(false);
  });

  it('is still the draft playing once a filter is moved by hand', () => {
    // What the rack's own edit leaves of its preset (`editedRack`).
    const edited = { ...draft, ...editedRack(draft) };
    expect(edited.presetId).toBe('');
    expect(playsSoundDraft(edited)).toBe(true);
    expect(isSoundDraftChanged(edited)).toBe(true);
  });

  it('is not the draft when another preset, or one changed by hand, plays', () => {
    // The controls: a preset picked over the draft, and that preset edited.
    const pop = { ...draft, presetId: 'pop' };
    const popEdited = { ...pop, ...editedRack(pop) };
    expect(playsSoundDraft(pop)).toBe(false);
    expect(playsSoundDraft(popEdited)).toBe(false);
    expect(isSoundDraftChanged(popEdited)).toBe(false);
  });
});
