/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { ISourceAnalysisUpdate } from '../../common/dsp/sourceAnalysis';
import type { IPlayingDeck } from '../../common/libraryPlaysOn';
import { claimPlayback, releasePlayback } from '../audio/playbackOwner';
import { reportError } from '../utils/logger';
import { updateRackGate } from './rackPlacement';
import { readDspSource, seedDspSource } from './sourceAnalysis';
import { setDspNativeDeviceGeneration } from './store';
import { readDspTrackLevelGains, setDspTrackLevelGains } from './useDspEngine';

/**
 * A PAGE THAT TAKES OVER A SONG ALREADY PLAYING (`common/libraryPlaysOn.ts`).
 *
 * The page before it was let go in the middle of a Library song, which the
 * native host has gone on playing. This one has to end up exactly where that
 * one was, with nothing of it heard: started the way a page starts, it would
 * load the song again from its element, cue the host to it, and tell the
 * engine of a new source, which it takes with 33 ms of silence and a cold
 * limiter (`sourceAnalysis.ts`, `latest`).
 *
 * So the page that leaves writes down what only it knew, and the page that
 * starts reads it BEFORE anything of the player or the rack exists
 * (`start.tsx`): where the rack runs, what the output was last told of the
 * sound, the song's gains. The mirror then takes the deck as it finds it
 * (`nativeMirror.ts`), and the page's own element stays quiet from its first
 * moment, as when the host is taken over from the Karaoke.
 *
 * Until the song is this page's, the page has not said its first word, so
 * main neither lets it go again nor sends it what was asked of it meanwhile
 * (`shell/WindowHolds.tsx`): a pause pressed on the taskbar pauses the song
 * and not a player that has none yet.
 */

/** What the page that leaves knows and main does not. */
export interface ISongLeft {
  trackId: string;
  path: string;
  isRackInEngine: boolean;
  source: ISourceAnalysisUpdate;
  gains: readonly [inputDb: number, loudnessDb: number];
  /** Listened to so far, and at what point of the song that was (`usePlayCounter`). */
  heard?: { heardMs: number; atMs: number; isCounted: boolean };
}

export interface ITakeOver extends ISongLeft {
  deck: IPlayingDeck;
}

const KEY = 'fluideq.songLeftPlaying';

/** As the page goes, for the one after it. */
export const leaveSongPlaying = (
  song: Omit<ISongLeft, 'source' | 'gains'>,
): void => {
  const left: ISongLeft = {
    ...song,
    source: readDspSource(),
    gains: readDspTrackLevelGains(),
  };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(left));
  } catch (error) {
    // The page after this one starts as any other: the song is cued again.
    reportError('Leaving the song to the next page', error);
  }
};

const isGain = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Read once: a page started later for another reason must not find it. */
const readSongLeft = (): ISongLeft | undefined => {
  try {
    const raw: unknown = JSON.parse(
      window.sessionStorage.getItem(KEY) ?? 'null',
    );
    window.sessionStorage.removeItem(KEY);
    if (typeof raw !== 'object' || raw === null) {
      return undefined;
    }
    const left = raw as Partial<ISongLeft>;
    return typeof left.trackId === 'string' &&
      typeof left.path === 'string' &&
      typeof left.isRackInEngine === 'boolean' &&
      typeof left.source === 'object' &&
      Array.isArray(left.gains) &&
      left.gains.length === 2 &&
      left.gains.every(isGain)
      ? (left as ISongLeft)
      : undefined;
  } catch {
    // Nothing left, or nothing that can be read.
    return undefined;
  }
};

let current: ITakeOver | undefined;
/** What it was taken over with, for as long as the page lives. */
let begun: ITakeOver | undefined;
const listeners = new Set<() => void>();

/** The song being taken over, until it is this page's. */
export const readTakeOver = (): ITakeOver | undefined => current;

/** The song this page took over, taken by now or not. */
export const readTakeOverBegun = (): ITakeOver | undefined => begun;

/** The song is this page's, or it is not to be had. */
export const endTakeOver = (): void => {
  if (current) {
    current = undefined;
    listeners.forEach((listener) => listener());
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useIsTakingOver = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => current !== undefined,
    () => false,
  );

/**
 * As the page starts, before the app is drawn. Nothing without both halves: a
 * song the page before left, and the host still playing that very song.
 */
export const beginTakeOver = async (): Promise<void> => {
  const left = readSongLeft();
  const ask = window.electron?.ipcRenderer?.readPlayingDeck;
  if (!left || !ask) {
    return;
  }
  const deck = await ask();
  if (
    !deck ||
    deck.path !== left.path ||
    !seedDspSource(left.source, left.isRackInEngine)
  ) {
    return;
  }
  current = { ...left, deck };
  begun = current;
  updateRackGate({
    libraryAudible: true,
    librarySourceReady: left.isRackInEngine,
  });
  setDspTrackLevelGains(left.gains[0], left.gains[1]);
  setDspNativeDeviceGeneration(deck.deviceGeneration);
  if (deck.isPlaying) {
    claimPlayback('library');
  }
};

/**
 * The song is not to be had after all: the queue came back without it, or
 * its host is gone. It is stopped, or it would play on with nobody to stop it.
 */
export const giveUpTakeOver = (): void => {
  if (!current) {
    return;
  }
  window.electron?.ipcRenderer?.pauseDspHost?.()?.catch(() => undefined);
  releasePlayback('library');
  endTakeOver();
};

/** Test seam. */
export const resetTakeOver = (): void => {
  current = undefined;
  begun = undefined;
  listeners.clear();
};
