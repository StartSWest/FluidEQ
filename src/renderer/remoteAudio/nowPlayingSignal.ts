/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TRemoteAudioSignal } from '../../common/remoteAudio';
import { setSinglePlayerFromLink } from '../utils/singlePlayer';
import { heardHere, linkPaused, type ILinkRecord } from './linkRecords';
import type { ILinkedSoundBook } from './linkedSoundBook';

/**
 * A linked computer's now-playing message, taken in (`RemoteAudioContext`):
 * what its bar shows and the sound its song comes with, its one-player
 * switch, and its press. Apart from the provider for the line ceiling.
 */
export interface INowPlayingHost {
  records: ReadonlyMap<string, ILinkRecord>;
  sounds: ILinkedSoundBook;
  bothWays: boolean;
  publish(): void;
  acceptRemoteStart(peerId: string): void;
}

const acceptNowPlaying = (
  peerId: string,
  record: ILinkRecord,
  signal: Extract<TRemoteAudioSignal, { kind: 'now-playing' }>,
  host: INowPlayingHost,
): void => {
  record.nowPlaying = signal.playing;
  // The sound its song comes with: at once where its key is known, and once
  // read where it is new — to the record as it is then, if still linked.
  record.linkedSound = host.sounds.hear(peerId, signal.sound, (sound) => {
    const current = host.records.get(peerId);
    if (current) {
      current.linkedSound = sound;
      host.publish();
    }
  });
  host.publish();
  // Paused, its players and its one-player switch reach nothing here.
  if (linkPaused(record)) {
    return;
  }
  // The one-player switch, changed over there: the same switch here.
  if (signal.singlePlayer !== undefined) {
    setSinglePlayerFromLink(signal.singlePlayer, peerId);
  }
  // The press, acted on as it arrives and never stored: a description
  // kept in state gets re-read every time anything else changes, and
  // reading a press twice is what stopping the music twice looks like.
  // `started` is the other computer's word that somebody pressed play
  // there — see `startedHere` — and it counts only where that
  // computer's sound is played here.
  if (
    signal.started === true &&
    signal.playing?.isPlaying === true &&
    heardHere(record, host.bothWays)
  ) {
    host.acceptRemoteStart(peerId);
  }
};

export default acceptNowPlaying;
