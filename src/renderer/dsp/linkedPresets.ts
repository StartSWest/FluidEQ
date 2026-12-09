/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILinkedPreset } from '../../common/remoteSongSound';
import { addUserDspPreset, findUserDspPreset } from './userDspPresets';

/**
 * Chains a linked computer sent with its songs (`remoteSongSound.ts`), lent
 * to this computer's pickers while they may play.
 *
 * A chain the sender saved is not one of this computer's, so nothing here
 * could name it or put it on. It is kept here under the id it travels
 * under (`linkedPresetIdOf`) — `resolveDspPreset`, its curve and its name
 * look here after the listener's own chains — and never saved: the sound a
 * linked computer sends plays only while its song does (Ivan, 2026-12-09).
 * "Save for this song" keeps it (`adoptLinkedPreset`), under the same id.
 *
 * The last few are kept, not only the one playing: the song before still
 * holds the loan for the moment its hand-back waits on the next song's
 * answer, and the picker names what plays until then.
 */
const KEPT = 8;

const lent = new Map<string, ILinkedPreset>();

export const rememberLinkedPreset = (preset: ILinkedPreset): void => {
  lent.delete(preset.id);
  lent.set(preset.id, preset);
  [...lent.keys()].slice(0, Math.max(0, lent.size - KEPT)).forEach((id) => {
    lent.delete(id);
  });
};

export const findLinkedPreset = (id: string): ILinkedPreset | undefined =>
  lent.get(id);

/**
 * A lent chain made one of the listener's own, under the id it played
 * under, so the song's sound saved with it names a chain that stays. One
 * already kept — the same chain sent again, its id being its content's — is
 * left as it is.
 */
export const adoptLinkedPreset = async (id: string): Promise<void> => {
  const preset = lent.get(id);
  if (!preset || findUserDspPreset(id)) {
    return;
  }
  await addUserDspPreset(preset.name, preset.settings, preset.curve, id);
};

/** Between isolated sessions (tests). */
export const forgetLinkedPresets = (): void => lent.clear();
