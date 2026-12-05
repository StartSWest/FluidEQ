/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ITagTrackMove } from './tagFields';

/**
 * Songs a tag write renamed this session, by the id each had to the id it
 * has now (a song's id is its path's).
 *
 * Kept because the song playing can be renamed under the player: its media
 * element still names the song by the id it loaded it under, and the player
 * has to know that the new id is the song it already holds, not a new one
 * to start from the top.
 */
export type TTrackRenames = Map<string, string>;

/**
 * Notes a rename. An id that is a song's again (Undo naming a file back) is
 * taken out as a key, which is what keeps every chain of renames free of
 * loops: the target of a new rename never leads anywhere.
 */
export const noteTrackRename = (
  renames: TTrackRenames,
  move: ITagTrackMove,
): void => {
  if (move.from === move.to) {
    return;
  }
  renames.delete(move.to);
  renames.set(move.from, move.to);
};

/** The id a song has now, through every rename since it had `id`. */
export const currentTrackIdOf = (
  renames: ReadonlyMap<string, string>,
  id: string,
): string => {
  let at = id;
  // Bounded all the same: one step per rename noted is the longest chain.
  for (let step = 0; step < renames.size; step += 1) {
    const next = renames.get(at);
    if (next === undefined) {
      return at;
    }
    at = next;
  }
  return at;
};
