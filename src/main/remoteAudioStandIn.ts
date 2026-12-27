/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILibraryTrack } from '../common/library/types';
import type { ILanRemoteAudioSignal } from '../common/remoteAudio';
import {
  describeLibraryForRemote,
  describeSystemForRemote,
  nowPlayingWireKey,
} from '../common/remoteNowPlaying';
import { readRemoteSongSoundRef } from '../common/remoteSongSound';
import type { ISystemMediaSnapshot } from './systemMedia';

/**
 * SHARE AUDIO'S SIDE OF THE WINDOW, WHILE THE WINDOW'S PAGE IS LET GO.
 *
 * The sound between linked computers was always main's. The page tells the
 * others what plays here, hears what plays there and what is pressed there,
 * and keeps to one player at a time across the wire; and for that it used to
 * be kept for as long as a computer was linked at all, which on a computer
 * with a pair is always ("keeps its page for: library, songs, share-audio",
 * the first real window, 2026-12-27).
 *
 * Asleep, there is little of it left to do. What plays here is another
 * program, which main reads itself, or the Library, which main carries from
 * song to song (`libraryPlaysOn.ts`): either is described in the page's own
 * words (`common/remoteNowPlaying.ts`). The Library's next song used to need
 * the page for the telling alone, so a computer with a pair had its window
 * back at every one of them (Ivan's, 2026-12-27). And what arrives either needs the page, which
 * is woken for it, or is kept by main for the page to hear as it loads
 * (`told` in `ipc/remoteAudio.ts`):
 *
 * - A computer whose sound plays here starts a song: the page is woken, and
 *   keeps itself for as long as that plays. Somebody pressing play there also
 *   pauses what plays here, at once and not when the page is up.
 * - A press on this computer's player, and the one-player switch changed
 *   there: delivered to the page, woken for it.
 *
 * A song with a sound of its own wakes the page by itself, another program's
 * (`ipc/songSoundWake.ts`) and the Library's alike, so the one sound a
 * description made here ever carries is that of the Library song the page
 * left playing, as the page told it.
 */
export interface IRemoteAudioStandInDeps {
  /** Whether the page is let go, or not up again yet. */
  isAsleep: () => boolean;
  /** The page had again. It hears every link as it stands as it loads. */
  wake: () => void;
  /** Something that happened once, for the page to act on: woken for it. */
  deliver: (message: ILanRemoteAudioSignal) => void;
  send: (message: ILanRemoteAudioSignal) => void;
  /** Whether that computer's sound plays here now. */
  isHeard: (peerId: string) => boolean;
  /** Paused at either end: neither acts on the other's players. */
  isPaused: (peerId: string) => boolean;
  isSinglePlayer: () => boolean;
  /** Whether main carries the Library on with the page let go. */
  isLibraryPlaying: () => boolean;
  /** Every other program of this computer that plays is asked to pause. */
  pausePlayersHere: () => void;
}

export interface IRemoteAudioStandIn {
  /** Every reading of what this computer's other programs play. */
  heardMedia: (snapshot: ISystemMediaSnapshot | undefined) => void;
  /** What the page tells a linked computer, as it goes out. */
  pageSaid: (message: ILanRemoteAudioSignal) => void;
  /** The Library's song that plays with the page let go, and its clock. */
  heardLibrary: (
    song: ILibraryTrack,
    positionMs: number,
    durationMs: number,
  ) => void;
  /** What a linked computer says. True: it is the page's, which is there. */
  heardSignal: (message: ILanRemoteAudioSignal) => boolean;
  /**
   * Whether one was playing here at the last reading. A page that has just
   * loaded would take it for somebody pressing play, and the other computer
   * would stop its own music for it.
   */
  isPlayingHere: () => boolean;
  /** Every link gone. */
  reset: () => void;
}

const createRemoteAudioStandIn = ({
  isAsleep,
  wake,
  deliver,
  send,
  isHeard,
  isPaused,
  isSinglePlayer,
  isLibraryPlaying,
  pausePlayersHere,
}: IRemoteAudioStandInDeps): IRemoteAudioStandIn => {
  const peers = new Set<string>();
  /** The computers playing something, and those of them heard here. */
  const playingThere = new Set<string>();
  const heardHere = new Set<string>();

  /**
   * What the player here was last seen doing. Kept while it is gone from
   * Windows' list, which flaps: back and playing, nobody pressed anything
   * (`startedHere` in the page's own half).
   */
  let wasPlaying = false;
  /** The description this has given, and the computers that have heard it. */
  let given: string | undefined;
  const told = new Set<string>();

  const heardMedia = (snapshot: ISystemMediaSnapshot | undefined) => {
    const isPlaying = snapshot?.isPlaying === true;
    const wasBefore = wasPlaying;
    if (snapshot) {
      wasPlaying = isPlaying;
    }
    if (!isAsleep() || isLibraryPlaying()) {
      // The page describes, and of two that play it is FluidEQ's own it
      // describes, as `heardLibrary` does. This starts anew after either.
      given = undefined;
      told.clear();
      return;
    }
    if (!isPlaying && !wasBefore && given === undefined) {
      // Nothing of this has played since the page went: what the page said
      // last stands, a Library song it paused among it.
      return;
    }
    const playing = snapshot && describeSystemForRemote(snapshot);
    const key = nowPlayingWireKey(playing);
    const isNews = key !== given;
    given = key;
    peers.forEach((peerId) => {
      if (isPaused(peerId)) {
        // It hears the description as it stands once it resumes.
        told.delete(peerId);
        return;
      }
      if (!isNews && told.has(peerId)) {
        return;
      }
      told.add(peerId);
      send({
        peerId,
        signal: {
          kind: 'now-playing',
          playing,
          ...(isNews && isPlaying && !wasBefore ? { started: true } : {}),
        },
      });
    });
  };

  /**
   * The sound of its own that the page last sent with a song, its content
   * with it, and the computers that have been told that content.
   */
  let sound: ReturnType<typeof readRemoteSongSoundRef>;
  const knowSound = new Set<string>();
  /** The Library song told here last, and the second of it. */
  let songId: string | undefined;
  let songSecond: number | undefined;

  const pageSaid = ({ peerId, signal }: ILanRemoteAudioSignal) => {
    if (signal.kind !== 'now-playing') {
      return;
    }
    songId = undefined;
    const said = readRemoteSongSoundRef(signal.sound);
    if (said?.key !== sound?.key) {
      knowSound.clear();
      sound = undefined;
    }
    if (said) {
      // Named without its content only to a computer that has had it.
      knowSound.add(peerId);
      sound = said.told ? said : (sound ?? said);
    }
  };

  /** Its content only where that computer has not been told it yet. */
  const soundFor = (peerId: string): { sound?: unknown } => {
    if (!sound) {
      return {};
    }
    if (knowSound.has(peerId)) {
      return { sound: { key: sound.key, kind: sound.kind } };
    }
    knowSound.add(peerId);
    return { sound };
  };

  const heardLibrary = (
    song: ILibraryTrack,
    positionMs: number,
    durationMs: number,
  ) => {
    const second = Math.floor(positionMs / 1_000);
    if (!isAsleep() || (song.id === songId && second === songSecond)) {
      return;
    }
    if (songId !== undefined && song.id !== songId) {
      // Gone on to: main goes on to no song that has a sound of its own.
      sound = undefined;
    }
    songId = song.id;
    songSecond = second;
    const playing = describeLibraryForRemote(song, positionMs, durationMs);
    peers.forEach((peerId) => {
      // One paused hears it as it stands within a second of resuming.
      if (!isPaused(peerId)) {
        send({
          peerId,
          signal: { kind: 'now-playing', playing, ...soundFor(peerId) },
        });
      }
    });
  };

  const forget = (peerId: string) => {
    peers.delete(peerId);
    knowSound.delete(peerId);
    playingThere.delete(peerId);
    heardHere.delete(peerId);
    told.delete(peerId);
  };

  const heardSignal = (message: ILanRemoteAudioSignal): boolean => {
    const { peerId, signal } = message;
    if (signal.kind === 'stop') {
      forget(peerId);
      return !isAsleep();
    }
    if (signal.kind === 'peer-ready') {
      forget(peerId);
      peers.add(peerId);
    }
    if (signal.kind === 'now-playing') {
      if (signal.playing?.isPlaying === true) {
        playingThere.add(peerId);
      } else {
        playingThere.delete(peerId);
      }
    }
    // Asked after every message, its switches being one: a song playing
    // there all along is heard here from the moment its Pause ends.
    const wasHeard = heardHere.has(peerId);
    const isHeardNow =
      playingThere.has(peerId) && isHeard(peerId) && !isPaused(peerId);
    if (isHeardNow) {
      heardHere.add(peerId);
    } else {
      heardHere.delete(peerId);
    }
    if (!isAsleep()) {
      return true;
    }
    if (isPaused(peerId)) {
      return false;
    }
    if (signal.kind === 'transport') {
      deliver(message);
      return false;
    }
    if (signal.kind === 'now-playing') {
      const isPress = signal.started === true && isHeardNow;
      if (isPress && isSinglePlayer()) {
        pausePlayersHere();
      }
      if (isPress || signal.singlePlayer !== undefined) {
        deliver(message);
        return false;
      }
    }
    if (isHeardNow && !wasHeard) {
      wake();
    }
    return false;
  };

  return {
    heardMedia,
    pageSaid,
    heardLibrary,
    heardSignal,
    isPlayingHere: () => wasPlaying,
    reset: () => [...peers].forEach(forget),
  };
};

export default createRemoteAudioStandIn;
