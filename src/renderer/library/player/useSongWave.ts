/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The wave of the song a position bar shows.
 *
 * The Library's bar and the Compact player's are one song's, and one of them is
 * mounted behind the other, so they ask as one: the first to show a song has
 * it read, the other finds it here, and the last to let it go gives it up.
 *
 * Nothing is asked for while the window is hidden. A bar nobody can see plays
 * through an evening's queue, and each of those songs would be a file read from
 * end to end for a picture that is replaced before it is ever looked at. The
 * song on when the window comes back is read then.
 */
import { useEffect, useSyncExternalStore } from 'react';
import {
  parseSongWave,
  type ISongWave,
} from '../../../common/library/songWave';

interface IShownWave {
  trackId: string;
  wave: ISongWave | undefined;
}

let shown: IShownWave | undefined;
let bars = 0;
const listeners = new Set<() => void>();

const publish = (next: IShownWave | undefined) => {
  shown = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Async, so a window whose bridge has no such call yet is a refusal too. */
const request = async (trackId: string | undefined) =>
  window.electron.ipcRenderer.librarySongWave(trackId);

const ask = async (trackId: string): Promise<void> => {
  if (shown?.trackId === trackId) {
    return;
  }
  const mine: IShownWave = { trackId, wave: undefined };
  publish(mine);
  const bytes = await request(trackId);
  // Another song by now, or none: this answer is for a bar that has moved on.
  if (shown === mine && bytes !== undefined) {
    publish({ trackId, wave: parseSongWave(bytes) });
  }
};

const letGo = () => {
  if (shown !== undefined && shown.wave === undefined) {
    publish(undefined);
    request(undefined).catch(() => undefined);
  }
};

/** The wave, once it is read; nothing before, nor for a song with none. */
const useSongWave = (trackId: string | undefined): ISongWave | undefined => {
  useEffect(() => {
    if (trackId === undefined) {
      return undefined;
    }
    bars += 1;
    const askIfSeen = () => {
      if (document.visibilityState === 'visible') {
        // Refused by main, or gone with it: the bar stays the line it is.
        ask(trackId).catch(() => undefined);
      }
    };
    askIfSeen();
    document.addEventListener('visibilitychange', askIfSeen);
    return () => {
      document.removeEventListener('visibilitychange', askIfSeen);
      bars -= 1;
      if (bars === 0) {
        letGo();
      }
    };
  }, [trackId]);

  return useSyncExternalStore(subscribe, () =>
    shown !== undefined && shown.trackId === trackId ? shown.wave : undefined,
  );
};

export default useSongWave;
