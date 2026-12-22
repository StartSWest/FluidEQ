/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Library does with a song whose file it cannot open.
 *
 * A file the player was told it could play (its format is one the player
 * reads, `isLibraryPlayable`) and that still fails to open is broken or gone:
 * Ivan's library holds an mp3 that is 2.5 MB of one repeated byte. The player
 * used to stop there with "cannot play this format" when the song was cut to,
 * and when it was crossed into, the previous song went on playing under the
 * broken one's name (2026-12-15). Now the list moves on to the next song, the
 * way it does at the end of one, and says which song it passed over.
 *
 * It stops instead where moving on cannot help: nothing after it (the end of
 * the list with repeat off, or a list of one), or a song it has already
 * passed over since the last one that opened — a whole list of broken files
 * on repeat would otherwise go round forever. And where the folder the song
 * is in has gone (`isFolderGone`): a drive unplugged in the middle of a list
 * fails every song on it, and moving on ran through all of them to the end,
 * with the place in the list lost.
 */
import {
  ILibraryQueue,
  advanceQueue,
  currentTrackId,
} from '../../../common/library/queue';

export type TUnplayableSkip =
  /** The song failing is no longer the one wanted: nothing to do. */
  | { kind: 'ignore' }
  | { kind: 'next'; queue: ILibraryQueue; nextTrackId: string }
  | { kind: 'stop' };

export const decideUnplayableSkip = (
  queue: ILibraryQueue,
  failedTrackId: string,
  passedOver: ReadonlySet<string>,
  isFolderGone = false,
): TUnplayableSkip => {
  if (currentTrackId(queue) !== failedTrackId) {
    return { kind: 'ignore' };
  }
  if (isFolderGone) {
    return { kind: 'stop' };
  }
  // Repeat one moves on like the rest: it says what a song's END does, and
  // `advanceQueue` treats it as off at the edge of the list.
  const next = advanceQueue(queue, 1);
  const nextTrackId = currentTrackId(next);
  if (
    nextTrackId === undefined ||
    nextTrackId === failedTrackId ||
    passedOver.has(nextTrackId)
  ) {
    return { kind: 'stop' };
  }
  return { kind: 'next', queue: next, nextTrackId };
};
