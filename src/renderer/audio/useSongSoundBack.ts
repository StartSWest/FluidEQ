/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../utils/I18nContext';
import {
  backToSaved,
  storedPresetOf,
  type ISongCardSound,
} from './songCardSound';
import { useSongSoundIndex } from './songSoundIndex';
import { useSongSoundNow } from './songSoundSession';

export interface ISongSoundBack {
  back: NonNullable<ISongCardSound['back']>;
  /** The preset it plays, where that is all it is. */
  presetId?: string;
}

/**
 * The sound kept for the song playing - its own or its album's - while
 * another was put on over it by hand: what it is called, and the way back.
 * Nothing while it plays as kept, or where none is kept.
 */
export default function useSongSoundBack(): ISongSoundBack | undefined {
  const { t } = useTranslation();
  const now = useSongSoundNow();
  const index = useSongSoundIndex();
  const stored = storedPresetOf(now, index);
  const back = backToSaved(now, index.eqById, t, stored);
  const presetId = stored ?? now.saved?.presetId;
  return back ? { back, ...(presetId ? { presetId } : {}) } : undefined;
}
