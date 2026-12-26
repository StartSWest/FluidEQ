/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useSyncExternalStore } from 'react';
import type { ISongChannels } from 'common/channelLevels';
import { reportError } from '../utils/logger';

/**
 * Each channel of the 5.1 or 7.1 song the Library's player holds, as its file
 * has them, while a meter shows them. The player folds such a song into two,
 * and nothing past it can tell them apart (`channel_levels.h`).
 *
 * Kept as a plain value and read on a drawing's own frames, as the rack's
 * readings are (`telemetryStore.ts`); what a component is told of is only
 * which channels there are, a few times an hour.
 */

const NONE: ISongChannels = { levels: [], isPlaying: false };

let song = NONE;
let told = '';
/** Readings taken, so that a drawing can tell a new one from the last. */
let count = 0;
/**
 * The song has stopped and something else sounds: its channels are not what is
 * heard, until it plays again.
 */
let isLeft = false;
let holders = 0;
let stop: (() => void) | undefined;
const listeners = new Set<() => void>();

/** What is told: the channels' names, and none for a song of two. */
const publish = () => {
  const next =
    !isLeft && song.levels.length > 2
      ? song.levels.map(({ name }) => name).join(' ')
      : '';
  if (next !== told) {
    told = next;
    listeners.forEach((listener) => listener());
  }
};

const accept = (next: ISongChannels) => {
  song = next;
  count += 1;
  isLeft &&= !next.isPlaying;
  publish();
};

const start = (): (() => void) => {
  const bridge = window.electron?.ipcRenderer;
  if (!bridge?.setDspHostChannels || !bridge.onDspHostChannels) {
    return () => undefined;
  }
  // Refused where there is no player yet, or one from before it can say.
  const ask = (isWanted: boolean) =>
    bridge
      .setDspHostChannels(isWanted)
      .catch((error: unknown) =>
        reportError("asking the player for a song's channels", error),
      );
  const stopHearing = bridge.onDspHostChannels(accept);
  // It starts with the first song and may have started since: a new one has
  // been asked nothing.
  const stopWatching = bridge.onDspHostState((state) => {
    if (state === 'ready') {
      ask(!document.hidden);
    } else {
      accept(NONE);
    }
  });
  // Nobody looks at a window that is not on screen.
  const look = () => ask(!document.hidden);
  document.addEventListener('visibilitychange', look);
  look();
  return () => {
    document.removeEventListener('visibilitychange', look);
    stopHearing();
    stopWatching();
    ask(false);
    accept(NONE);
  };
};

/** The newest reading, and which one it is. */
export const readSongChannels = (): { song: ISongChannels; count: number } => ({
  song,
  count,
});

/** It has stopped, and what is heard now is not it. */
export const leaveSongChannels = (): void => {
  isLeft = !song.isPlaying;
  publish();
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const readTold = () => told;

/** The names of its channels, front to back; none while there are only two. */
export const useSongChannelNames = (): string => {
  useEffect(() => {
    holders += 1;
    if (holders === 1) {
      stop = start();
    }
    return () => {
      holders -= 1;
      if (holders === 0) {
        stop?.();
        stop = undefined;
      }
    };
  }, []);
  return useSyncExternalStore(subscribe, readTold);
};
