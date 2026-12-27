/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILanRemoteAudioSignal } from '../common/remoteAudio';
import {
  describeSystemForRemote,
  nowPlayingWireKey,
  wireMs,
} from '../common/remoteNowPlaying';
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
 * Asleep, there is little of it left to do. None of FluidEQ's own players
 * plays (each keeps the page while it does), so what plays here is another
 * program, which main reads itself and describes in the page's own words
 * (`common/remoteNowPlaying.ts`). And what arrives either needs the page, which
 * is woken for it, or is kept by main for the page to hear as it loads
 * (`told` in `ipc/remoteAudio.ts`):
 *
 * - A computer whose sound plays here starts a song: the page is woken, and
 *   keeps itself for as long as that plays. Somebody pressing play there also
 *   pauses what plays here, at once and not when the page is up.
 * - A press on this computer's player, and the one-player switch changed
 *   there: delivered to the page, woken for it.
 *
 * A song with a sound of its own wakes the page by itself
 * (`ipc/songSoundWake.ts`), so a description made here never has to carry one.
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
  /** Every other program of this computer that plays is asked to pause. */
  pausePlayersHere: () => void;
}

export interface IRemoteAudioStandIn {
  /** Every reading of what this computer's other programs play. */
  heardMedia: (snapshot: ISystemMediaSnapshot | undefined) => void;
  /** What the page tells a linked computer, as it goes out. */
  pageSaid: (message: ILanRemoteAudioSignal) => void;
  /** A Library song playing on with the page let go, and where it is now. */
  heardLibrary: (positionMs: number) => void;
  /** What a linked computer says. True: it is the page's, which is there. */
  heardSignal: (message: ILanRemoteAudioSignal) => boolean;
  /**
   * Whether one was playing here at the last reading. A page that has just
   * loaded would take it for somebody pressing play, and the other computer
   * would stop its own music for it.
   */
  isPlayingHere: () => boolean;
  /** Whether any computer is linked to this one. */
  isLinked: () => boolean;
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
    if (!isAsleep()) {
      // The page describes; from its next sleep on, this starts anew.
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
   * What each computer was last told by the page. The Library's song is the
   * page's to describe, its album and its sound with it; with the page let go
   * in the middle of it, only where it has got to moves.
   */
  const pageTold = new Map<
    string,
    Extract<ILanRemoteAudioSignal['signal'], { kind: 'now-playing' }>
  >();
  let librarySecond: number | undefined;

  const pageSaid = ({ peerId, signal }: ILanRemoteAudioSignal) => {
    if (signal.kind === 'now-playing') {
      const { started: _started, singlePlayer: _switch, ...described } = signal;
      pageTold.set(peerId, described);
    }
  };

  const heardLibrary = (positionMs: number) => {
    const second = Math.floor(positionMs / 1_000);
    if (!isAsleep() || second === librarySecond) {
      return;
    }
    librarySecond = second;
    peers.forEach((peerId) => {
      const last = pageTold.get(peerId);
      if (
        last?.playing?.library &&
        last.playing.isPlaying &&
        !isPaused(peerId)
      ) {
        send({
          peerId,
          signal: {
            ...last,
            playing: { ...last.playing, positionMs: wireMs(positionMs) },
          },
        });
      }
    });
  };

  const forget = (peerId: string) => {
    peers.delete(peerId);
    pageTold.delete(peerId);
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
    isLinked: () => peers.size > 0,
    reset: () => [...peers].forEach(forget),
  };
};

export default createRemoteAudioStandIn;
