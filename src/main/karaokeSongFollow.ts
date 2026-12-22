/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import {
  isAnotherSongsDraft,
  moveKaraokeMakerDraft,
} from './karaokeMakerStorage';
import { followKaraokeSessionFile } from './karaokeSession';
import {
  type IKaraokeAudioFacts,
  karaokeSongKeyOfFacts,
  noteKaraokeSongMove,
} from './karaokeSongMoves';
import { moveKaraokeStems } from './karaokeStems';

/** A song's old key and its new one, for what the window keeps by them. */
export interface IKaraokeSongMove {
  from: string;
  to: string;
}

/**
 * A song's Karaoke work, kept with it through a write of its own file.
 *
 * The moves find what there is to move, and queue it, before they first
 * wait; the new key is noted in the same turn. Nothing can ask for the song
 * between the two.
 */
const followKaraokeSong = async (
  userDataDir: string,
  before: IKaraokeAudioFacts,
  after: IKaraokeAudioFacts,
): Promise<IKaraokeSongMove | undefined> => {
  const move = {
    from: karaokeSongKeyOfFacts(before),
    to: karaokeSongKeyOfFacts(after),
  };
  // The list opened at the next launch names files by where they are.
  const listed = followKaraokeSessionFile(
    userDataDir,
    before.path,
    after.path,
  ).catch((error: unknown) =>
    log.error('The Karaoke list could not follow a renamed song', error),
  );
  if (
    move.from === move.to ||
    // Followed there, a Maker open on this one would save into the other's.
    isAnotherSongsDraft(userDataDir, before, after)
  ) {
    await listed;
    return undefined;
  }
  const moving = [
    moveKaraokeMakerDraft(userDataDir, before, after),
    moveKaraokeStems(before, after),
  ];
  noteKaraokeSongMove(before, after);
  await listed;
  const results = await Promise.allSettled(moving);
  results.forEach((result) => {
    if (result.status === 'rejected') {
      // The song's tags are written either way; the work stays on disk.
      log.error('Karaoke work could not follow its song', result.reason);
    }
  });
  return move;
};

export default followKaraokeSong;
