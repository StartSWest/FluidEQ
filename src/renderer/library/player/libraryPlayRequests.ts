/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';

/**
 * Playing Library songs from a page outside the Library player's tree.
 *
 * The player's session is a context only the Library's own tree can read,
 * so the sound chat on the DSP page could not offer to play the album a
 * draft was just kept for: its Play key read no session and drew nothing,
 * and all the member saw was their own sound coming back, with nothing
 * saying why or how to hear the album's (Ivan, 2026-12-13, after "Keep for
 * this album" with another artist playing: "it turns it off all and
 * custom"). The player answers these from inside its tree
 * (`LibraryPlayAnswer`), and only while it is mounted: before the Library
 * has been opened nobody can play, so nobody offers to.
 */

type TPlay = (ids: readonly string[], startId: string) => void;

let player: TPlay | undefined;
const listeners = new Set<() => void>();

const announce = () => listeners.forEach((listener) => listener());

/** The Library player's own answer, set while it is mounted. */
export const answerLibraryPlay = (play: TPlay): (() => void) => {
  player = play;
  announce();
  return () => {
    if (player === play) {
      player = undefined;
      announce();
    }
  };
};

/** Plays these songs, from the first; false when there is no player to. */
export const requestLibraryPlay = (ids: readonly string[]): boolean => {
  const [first] = ids;
  if (!player || first === undefined) {
    return false;
  }
  player(ids, first);
  return true;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Whether a press can be answered now. */
export const useCanRequestLibraryPlay = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => player !== undefined,
    () => false,
  );
