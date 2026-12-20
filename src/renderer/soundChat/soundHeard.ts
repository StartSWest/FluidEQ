/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings, IEqSettings } from '../../common/dsp/chain';
import {
  portableDspChainSettings,
  portableDspCurve,
} from '../../common/dsp/dspChainPresetFile';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import {
  playsSoundDraft,
  type ISoundBefore,
  type ISoundProfile,
} from '../../common/soundChat/soundChat';
import { savedChainOver } from '../dsp/dspPresetCatalog';
import type { TSoundHearing } from './soundChatStore';

/**
 * What the rack playing is, beside a kept draft: the draft, the sound from
 * before the chat (the same chain, by its names, as the one the chat
 * started from), or another sound. "Not the draft" used to be read as
 * "before", so another album's own sound was announced as the member's
 * sound from before the chat.
 */
const soundHeard = (
  rack: IDspSettings,
  before: ISoundBefore,
): TSoundHearing => {
  if (playsSoundDraft(rack)) {
    return 'draft';
  }
  const was = before.settings;
  return rack.presetId === was.presetId &&
    rackModifiedFrom(rack) === rackModifiedFrom(was)
    ? 'before'
    : 'other';
};

export default soundHeard;

/** A rack and curve as a sound, its names and the listener's own level aside. */
const soundOf = (settings: IDspSettings, curve: IEqSettings | undefined) => {
  const { modifiedFrom: _from, ...rack } = portableDspChainSettings(settings);
  return JSON.stringify([rack, portableDspCurve(curve) ?? null]);
};

/**
 * The rack playing, with `curve` its preset's, is `profile`'s sound under
 * any name: the draft itself, or the preset or record's own preset it was
 * kept as. Kept for an album, a draft's card no longer knew its sound was
 * playing and offered to put it on (Ivan, 2026-12-19: "si ya está puesta no
 * debería ponerse el botón porque confunde").
 *
 * The profile is compared as it plays over this rack (`savedChainOver`),
 * never as the tool wrote it: a chain put on keeps the listener's surround,
 * Treble and Room, so the profile alone never equalled the rack playing it,
 * and the card still said "Play this one" over its own sound (2026-12-20).
 */
export const playsProfile = (
  rack: IDspSettings,
  curve: IEqSettings | undefined,
  profile: ISoundProfile,
): boolean =>
  soundOf(rack, curve) ===
  soundOf(savedChainOver(profile.settings, rack.presetId, rack), profile.curve);
