/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The half of "what is playing over there" for the computers whose sound
 * plays HERE — both ways, any linked computer can be one, whichever side
 * pasted the code. One whose sound is switched off here is not on this bar
 * and is not a player here: its press stops nothing on this computer.
 *
 * Turns what a sending computer said its bar is showing into the same
 * `ITransportSource` the app's own players publish, so the listener's bar
 * draws it with the same card and the same play button instead of "Nothing
 * playing" — the way `useSystemMediaSource` does for a browser tab on this
 * machine. The bar's third line names the computer.
 *
 * ONE DESCRIPTION, HOWEVER MANY SENDERS. The bar has room for one thing, and
 * the honest one is whichever sender is actually playing — the one that
 * started most recently while several are, since under the one-player rule
 * the others are being paused as it is drawn. A sender that has said nothing
 * yet, or whose bar is empty, is not a candidate.
 *
 * The buttons go back over the wire to the sender and are pressed there, on
 * whatever its bar is showing — and only the buttons the sender said its
 * source answers, the rule the bar already applies to a web page or a Windows
 * session here. No slider: a position read a second ago on another machine
 * is not a playhead this one can move honestly, so the step travels as a
 * delta and the sender resolves it against the truth.
 *
 * ONE PLAYER AT A TIME REACHES ACROSS THE WIRE, under the same switch that
 * governs the machine's other programs. The sender's song comes out of this
 * machine's speakers, so a library track started here over it is two things
 * at once through one curve — the fault the rule exists for. Both directions:
 *
 * - Something starts here, and the sender is asked to pause. While the remote
 *   plays it is registered as a player, so `claimPlayback` from the library
 *   and `stopAllPlayback` from a browser tab starting reach it exactly as they
 *   reach each other. It never claims playback itself.
 * - A sender says somebody pressed play over there, and everything here
 *   stops: the app's own players through the register, the machine's own
 *   player by name, and every OTHER sender that is playing — with three
 *   computers sending, the one whose user just pressed play is the one
 *   anybody wants to hear.
 *
 * THE PRESS IS A MESSAGE, NOT SOMETHING THIS END WORKS OUT. This end used to
 * compare each round of descriptions with the last and call a sender that had
 * appeared among the playing ones "started". Three ordinary things look
 * exactly like that and none of them is a press — a reconnection, which gives
 * the sender a brand new peer id; the sender's bar falling through to a
 * player that was already going on that machine, which is what the pause sent
 * from here CAUSES; and Windows' polled session list flapping. So the pause
 * this end sent came back one description later as a start, and the rule
 * stopped the very music whose user had just pressed play. `startedHere` on
 * the sender answers the question where it can be answered, and this end acts
 * on the answer and on nothing else.
 *
 * WHICH WAY ROUND IS THE WHOLE OF IT, and the two directions are not alike.
 * STOPPING WHAT THIS MACHINE IS PLAYING needs a press, because a description
 * this end misread is how the music died. PAUSING THE OTHER MACHINE may act
 * on a description, because a pause cannot come back as a press: it starts
 * nothing, and a player a sender's bar falls through to was playing already.
 * So a sender found playing while this machine has sound of its own is paused
 * — the press that happened here is the most recent thing anybody did, and
 * the sender is a reconnection whose pause never arrived, or a machine that
 * came back with its music still running. One player at a time keeps every
 * case; only the direction that could loop is held to the press.
 *
 * The stop spares the register's own `remote` entry, whose stopper is a pause
 * going back out over the wire — including to the computer that just pressed
 * play.
 */

import { useEffect, useRef, useState } from 'react';
import { remoteSongIdentity } from 'common/songIdentity';
import { REMOTE_NUDGE_LIMIT_MS } from '../../common/remoteAudio';
import type { TRemoteTransportCommand } from '../../common/remoteAudio';
import {
  getPlaybackOwner,
  registerPlayer,
  stopAllPlayback,
} from '../audio/playbackOwner';
import {
  clearTransportSource,
  isTransportPlaying,
  setTransportSource,
} from '../audio/transportSource';
import { useSinglePlayer } from '../utils/singlePlayer';
import { lendLinkedSound } from '../audio/linkedSongSound';
import type { IRemoteAudioComputer } from './remoteAudioState';

/** The sender worth the bar: the one that started last if it is still
 * playing, then any that is playing, then whoever described itself. */
export const pickRemoteNowPlaying = (
  computers: IRemoteAudioComputer[],
  lastStartedId?: string,
): IRemoteAudioComputer | undefined =>
  computers.find(
    (computer) =>
      computer.id === lastStartedId && computer.nowPlaying?.isPlaying === true,
  ) ??
  computers.find((computer) => computer.nowPlaying?.isPlaying === true) ??
  computers.find((computer) => computer.nowPlaying !== undefined);

/** Which senders have turned up playing since this end last looked. Used for
 * one thing only — deciding who to pause — and never for deciding whether
 * anything here should stop; see the direction rule above. */
export const nowPlayingSenders = (
  known: ReadonlySet<string>,
  playing: readonly string[],
): string[] => playing.filter((id) => !known.has(id));

const sendTransport = (peerId: string, command: TRemoteTransportCommand) => {
  window.electron.ipcRenderer
    .sendRemoteAudioLanSignal({
      peerId,
      signal: { kind: 'transport', ...command },
    })
    .catch(() => undefined);
};

/**
 * `computers` are the linked computers whose sound plays here.
 * `pausesOnSight` are the computers that joined this one (pasted its code):
 * of two linked computers that were both already playing, exactly one may
 * pause the other on sight, or each would pause the other and both would
 * fall silent — and of each pair, the one whose code was used is that one.
 * The press, which only ever comes from one of them, needs no such
 * tie-break.
 * `delays` is how far behind each one's sound plays here, by peer id, for
 * the bar to say beside its name.
 */
const useRemoteNowPlayingSource = (
  computers: IRemoteAudioComputer[],
  pausesOnSight: readonly string[],
  delays: Readonly<Record<string, number>>,
): ((peerId: string) => void) => {
  const singlePlayer = useSinglePlayer();
  const [lastStartedId, setLastStartedId] = useState<string | undefined>(
    undefined,
  );
  const computer = pickRemoteNowPlaying(computers, lastStartedId);
  const playing = computer?.nowPlaying;
  const peerId = computer?.id;
  const delayMs = peerId === undefined ? undefined : delays[peerId];
  const playingIds = computers
    .filter((entry) => entry.nowPlaying?.isPlaying === true)
    .map((entry) => entry.id);
  // Peer ids never contain a newline: they are the transport's own tokens.
  const playingKey = playingIds.join('\n');
  const playingIdsRef = useRef(playingIds);
  playingIdsRef.current = playingIds;

  useEffect(() => {
    if (!computer || !playing || !peerId) {
      clearTransportSource('remote');
      lendLinkedSound(undefined, undefined, '');
      return;
    }
    const identity = remoteSongIdentity(computer.name, playing);
    // The sound it sent with the song, beside the song, for Auto EQ to weigh
    // against this computer's own (`linkedSongSound.ts`). Taken away with
    // the song: by the branch above, and by the next song's own.
    lendLinkedSound(
      identity,
      computer.linkedSound,
      computer.name,
      playing.library?.album,
    );
    setTransportSource({
      owner: 'remote',
      title: playing.title,
      subtitle: playing.subtitle,
      origin: computer.name,
      delayMs,
      // Auto EQ's now-playing while this sender is heard here: its song,
      // and a Library song's album, as this computer's own sounds know them
      // (`remoteSongIdentity`). Cleared with the source above, so a link
      // that is paused, unlinked or dropped, a sender that stops sending and
      // a bar over there that empties all hand Auto EQ back to this
      // computer's own player at once.
      identity,
      isPlaying: playing.isPlaying,
      positionMs: playing.positionMs,
      durationMs: playing.durationMs,
      toggle: () => sendTransport(peerId, { command: 'toggle' }),
      stop: playing.canStop
        ? () => sendTransport(peerId, { command: 'stop' })
        : undefined,
      nudge: playing.canStep
        ? (deltaMs: number) =>
            sendTransport(peerId, {
              command: 'nudge',
              deltaMs: Math.max(
                -REMOTE_NUDGE_LIMIT_MS,
                Math.min(REMOTE_NUDGE_LIMIT_MS, deltaMs),
              ),
            })
        : undefined,
      next: playing.canNext
        ? () => sendTransport(peerId, { command: 'next' })
        : undefined,
      previous: playing.canPrevious
        ? () => sendTransport(peerId, { command: 'previous' })
        : undefined,
    });
  }, [computer, delayMs, peerId, playing]);

  const pausesOnSightRef = useRef(pausesOnSight);
  pausesOnSightRef.current = pausesOnSight;
  const knownPlayingRef = useRef<ReadonlySet<string>>(new Set());
  /** The computer whose user pressed play last. Written as that message
   * arrives rather than derived from state, because the round of pauses
   * below runs before any of that state has settled. */
  const pressedPeerRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const now = playingIdsRef.current;
    const appeared = nowPlayingSenders(knownPlayingRef.current, now);
    knownPlayingRef.current = new Set(now);
    // Something already making sound here when a sender turns up playing —
    // a player of ours, the machine's own, or a sender that was playing
    // before this round — means the sender is the one that stops. What
    // happened here is the newest thing anybody did.
    //
    // NEVER the computer that pressed play, which is held by name rather
    // than by what has settled by now: its press stopped ours as the message
    // arrived, but the machine's own session is read from a watcher that
    // polls, so "something is playing here" can still be true for a moment
    // after it was asked to stop. Reading that as a reason to pause would be
    // the press answered with a pause, which is the circle this whole file
    // is about.
    const pressed = pressedPeerRef.current;
    const toPause = appeared.filter(
      (id) => id !== pressed && pausesOnSightRef.current.includes(id),
    );
    const soundHere =
      getPlaybackOwner() !== undefined ||
      isTransportPlaying('system') ||
      now.some((id) => !appeared.includes(id));
    if (singlePlayer && soundHere) {
      toPause.forEach((id) => sendTransport(id, { command: 'pause' }));
    }
    // The exemption lasts as long as that computer is playing and no longer,
    // or a computer that pressed play an hour ago could come back over this
    // machine's music and keep it.
    if (pressed !== undefined && !now.includes(pressed)) {
      pressedPeerRef.current = undefined;
    }
    if (!singlePlayer || now.length === 0) {
      return undefined;
    }
    // While a sender plays, the sound arriving is a player of this machine's
    // as far as the one-player rule is concerned — it just is not one this
    // app can pause except by asking. Registered only while something is
    // actually playing, so a connected but silent computer is not a player.
    return registerPlayer('remote', () =>
      playingIdsRef.current.forEach((id) =>
        sendTransport(id, { command: 'pause' }),
      ),
    );
  }, [playingKey, singlePlayer]);

  const singlePlayerRef = useRef(singlePlayer);
  singlePlayerRef.current = singlePlayer;
  // Stable, and reads everything through refs: the signal handler that calls
  // it must not have to re-subscribe on every description a sender sends.
  const acceptStart = useRef((startedPeerId: string) => {
    setLastStartedId(startedPeerId);
    pressedPeerRef.current = startedPeerId;
    if (!singlePlayerRef.current) {
      return;
    }
    // Ours stops, the way it stops when a browser tab here starts — but never
    // the wire itself, or the pause would go to the computer that just
    // pressed play and to the others twice. The machine's own programs are
    // asked to pause, all of them and never with a toggle, which sent to
    // something paused would start it. Every other sender is asked in so many
    // words.
    stopAllPlayback('remote');
    if (isTransportPlaying('system')) {
      window.electron?.ipcRenderer
        .pauseOtherSystemPlayers()
        .catch(() => undefined);
    }
    playingIdsRef.current
      .filter((id) => id !== startedPeerId)
      .forEach((id) => sendTransport(id, { command: 'pause' }));
  });

  useEffect(
    () => () => {
      clearTransportSource('remote');
      lendLinkedSound(undefined, undefined, '');
    },
    [],
  );
  return acceptStart.current;
};

export default useRemoteNowPlayingSource;
