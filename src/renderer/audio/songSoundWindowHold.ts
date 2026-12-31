/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISongSoundState } from 'common/songSoundEvents';
import {
  isSongSoundAtWork,
  SONG_SOUND_CONSIDERED_CHANNEL,
} from 'common/songSoundWindow';
import { holdWindow } from '../shell/useWindowHold';

/**
 * The window's page kept while a saved sound is at work, and main told once
 * the song playing has been decided about (`common/songSoundWindow.ts`): in
 * that order, or main would let the page go between the two. The hold goes
 * out in the microtask it books, and this word in the one after.
 */

let release: (() => void) | undefined;
/** The song main was last told is decided about, by its key. */
let consideredKey: string | undefined;

/** After every step of the session; `lookups` are those main has not answered. */
const followSongSound = (state: ISongSoundState, lookups: number): void => {
  const isAtWork = lookups > 0 || isSongSoundAtWork(state);
  if (isAtWork && !release) {
    release = holdWindow('songs');
  } else if (!isAtWork && release) {
    release();
    release = undefined;
  }
  const key = state.playing?.isPlaying ? state.playing.identity.key : undefined;
  if (key === undefined || lookups > 0) {
    // Paused and started again, the song is one main asks about again.
    consideredKey = undefined;
    return;
  }
  if (key === consideredKey) {
    return;
  }
  consideredKey = key;
  queueMicrotask(() =>
    window.electron?.ipcRenderer?.sendMessage?.(SONG_SOUND_CONSIDERED_CHANNEL, [
      key,
    ]),
  );
};

export default followSongSound;
