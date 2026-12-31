/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * This computer's half of "what is playing over there", told to every
 * computer linked with it — both ways, each plays the other's sound.
 *
 * A computer playing sound it did not start had a bar that said "Nothing
 * playing" through a whole album. This tells it what this computer's own bar
 * is showing — the same description `pickTransportOwner` hands the bar here,
 * whether that is a library track, a karaoke session, a Media page or a
 * browser tab Windows reported — and carries the listener's play/pause press
 * back to the same source.
 *
 * ONE MESSAGE A SECOND AT MOST, and none while nothing changes. Position is
 * republished several times a second by every player; a control message per
 * tick would be noise beside the PCM stream, and a paused song has nothing
 * new to say. The message goes out when the title, the line under it, the
 * play state, the length or the whole second of position moves, and again
 * when a listener (re)connects, because a listener that joined mid-song has
 * not heard the description yet.
 *
 * EACH CARRIES THE SONG'S SOUND BY ITS KEY, AND ITS CONTENT ONCE. What this
 * computer's Auto EQ plays for the song (`useSongSoundToSend`) goes out
 * whole on the first message that names it to each computer, and as its key
 * on every one after (`remoteSongSound.ts`).
 *
 * AND ONE OF THOSE MESSAGES SAYS SOMEBODY PRESSED PLAY HERE. That is the only
 * thing the listener's one-player rule acts on, and it is raised here because
 * this is the only end that can tell a press from a description: see
 * `startedHere`.
 */

import { useCallback, useEffect, useRef } from 'react';
import type {
  IRemoteNowPlaying,
  TRemoteTransportCommand,
} from '../../common/remoteAudio';
import {
  nowPlayingWireKey,
  wireMs,
  wireText,
} from '../../common/remoteNowPlaying';
import type { IRemoteSongSoundWire } from '../../common/remoteSongSound';
import { usePlaybackOwner } from '../audio/playbackOwner';
import type { TPlaybackOwner } from '../audio/playbackOwner';
import pickTransportOwner from '../audio/transportRouting';
import {
  useLastTransportOwner,
  useTransportSources,
} from '../audio/transportSource';
import type { ITransportSource } from '../audio/transportSource';
import { readTakeOverBegun } from '../dsp/takeOver';
import { onSinglePlayerChange } from '../utils/singlePlayer';
import performLocalTransport from './localTransportCommand';
import useSongSoundToSend, {
  type ISongSoundToSend,
} from './useSongSoundToSend';

/** The sender's bar description, reduced to what another machine can draw. */
export const describeForRemote = (
  source: ITransportSource | undefined,
): IRemoteNowPlaying | undefined => {
  if (!source || !source.title.trim()) {
    return undefined;
  }
  return {
    title: wireText(source.title),
    subtitle: wireText(source.subtitle ?? '') || undefined,
    artist: source.identity?.artist && wireText(source.identity.artist),
    // The Library's own song only, for the listener's Auto EQ to find it
    // and its album in the listener's own Library (`remoteLibrarySongOf`).
    ...(source.owner === 'library' && source.librarySong
      ? { library: source.librarySong }
      : {}),
    isPlaying: source.isPlaying,
    positionMs: wireMs(source.positionMs),
    durationMs: wireMs(source.durationMs),
    canNext: source.next !== undefined,
    canPrevious: source.previous !== undefined,
    // The same two questions `SourceTransportBar` asks: a step needs either a
    // relative nudge or a seekable, measured source.
    canStep:
      source.nudge !== undefined ||
      (source.seek !== undefined && source.durationMs > 0),
    canStop: source.stop !== undefined,
  };
};

/**
 * What the sender describes to the listener: its own bar, and then the
 * machine's own player even when paused.
 *
 * The bar here keeps a paused browser tab only while it is the last thing
 * played on this machine — see `setTransportSource` — and otherwise goes to
 * this app's last song. On the listener any paused thing here is worth
 * describing: it is exactly what the press on its bar will resume, and
 * describing nothing took the bar away with the pause. So the sender falls
 * through to the machine's player, paused or not, before saying it has
 * nothing. Stop is different: a stopped session leaves Windows' list and the
 * description honestly ends.
 */
export const pickSourceForRemote = (
  sources: Partial<Record<TPlaybackOwner, ITransportSource>>,
  playingOwner: TPlaybackOwner | undefined,
  lastOwner: TPlaybackOwner | undefined,
): ITransportSource | undefined => {
  // Never the other computer's own song. Both ways, this computer's bar also
  // shows what a linked computer is playing here (`remote`), and described
  // back over the wire it came home as that computer's "From" lane naming its
  // own song (Ivan's two PCs, 2026-10-02) — and as a player there that never
  // stops, for the one-player rule to pause. What goes out is this computer's
  // own sound, which never carries the other's (`lanAudioHelper.ts`), so its
  // description cannot either.
  const own: Partial<Record<TPlaybackOwner, ITransportSource>> = {
    ...sources,
  };
  delete own.remote;
  const local = (owner: TPlaybackOwner | undefined) =>
    owner === 'remote' ? undefined : owner;
  // No tab: the sender's bar on a page that is not a player, which is the
  // one that falls through to whatever is actually making the sound.
  const owner = pickTransportOwner(
    undefined,
    own,
    local(playingOwner),
    local(lastOwner),
  );
  return owner === undefined ? own.system : own[owner];
};

/**
 * Whether this description is somebody pressing play ON THIS MACHINE.
 *
 * The listener stops its own music for this, so it has to mean a press and
 * nothing else. Three things that are not a press all look identical in a
 * description that says "playing", and each of them silenced a listener that
 * was happily playing its own album:
 *
 * - THE BAR CHANGING WHAT IT POINTS AT. The listener pauses this machine's
 *   library, the bar falls through to the browser tab that was already
 *   playing here, and the description goes from paused to playing with nobody
 *   near the keyboard. That is the pause coming back as a start, which is the
 *   loop: the listener stops its own player for it and pauses this one again.
 * - A RECONNECTION. The link drops, the peer is new, and the sender
 *   re-announces the song it has been playing all along.
 * - WINDOWS' POLLED SESSION LIST FLAPPING, which republishes a player's state
 *   without the player having done anything.
 *
 * So the question is asked of the PLAYER, not of the bar: this player was not
 * playing a moment ago and is playing now. `seen` carries what each of this
 * machine's players was last doing, and it is what separates the three above
 * from a press — each of them describes a player this machine already knew
 * was playing.
 *
 * ANYTHING ELSE THAT STARTS IS A PRESS, including a player this end is seeing
 * for the first time: a program launched straight into playing publishes its
 * Windows session already playing, and somebody plainly pressed play on it.
 * One player at a time is the whole point of the rule and it does not get
 * holes cut in it to make a loop impossible — the loop is stopped by the
 * clause above, which no starting player can trip.
 *
 * `seen` keeps a player that goes away, which is the other half of that: a
 * Windows session that disappears and comes back playing — the list is
 * polled, and it flaps — is remembered as the one that was already playing.
 */
export const startedHere = (
  seen: ReadonlyMap<TPlaybackOwner, boolean>,
  source: ITransportSource | undefined,
): boolean =>
  source !== undefined && source.isPlaying && seen.get(source.owner) !== true;

/**
 * The song's sound as it goes to one computer: its content only where that
 * computer has not been told this key yet. `told` holds the last key each
 * computer was told, and no more — the listener keeps a few, and a sender
 * that assumed it kept more would name a key it no longer has.
 */
export const soundForPeer = (
  sound: ISongSoundToSend | undefined,
  told: Map<string, string>,
  peerId: string,
): IRemoteSongSoundWire | undefined => {
  if (!sound) {
    return undefined;
  }
  if (told.get(peerId) === sound.key) {
    return { key: sound.key, kind: sound.kind };
  }
  told.set(peerId, sound.key);
  return { key: sound.key, kind: sound.kind, told: sound.content };
};

/** What each of this machine's players was last seen doing. */
export type TSeenPlayers = Map<TPlaybackOwner, boolean>;

/**
 * Seen by a page before it has drawn anything: the Library, where it takes
 * over a song that main carried on with (`takeOver.ts`). Unseen, a window
 * opened again in the middle of an album was told to the linked computers as
 * somebody pressing play, and under one player at a time they stopped their
 * own music for it.
 */
export const seenAsPageStarts = (): TSeenPlayers =>
  new Map(readTakeOverBegun()?.deck.isPlaying ? [['library', true]] : []);

const useRemoteNowPlayingBroadcast = (
  peerIds: readonly string[],
  /**
   * Kept by the caller, which hears from main what played before this page
   * did: a page loaded again, as one let go while the window was put away
   * is, had seen nothing, and told the others that somebody had just pressed
   * play on a song playing all along. They stopped their own music for it.
   */
  seenRef: { readonly current: TSeenPlayers },
): ((command: TRemoteTransportCommand) => void) => {
  const sources = useTransportSources();
  const playingOwner = usePlaybackOwner();
  const lastOwner = useLastTransportOwner();
  const source = pickSourceForRemote(sources, playingOwner, lastOwner);
  const sourceRef = useRef(source);
  sourceRef.current = source;

  const playing = describeForRemote(source);
  // Asked about only while a computer is linked to send it to.
  const sound = useSongSoundToSend(
    peerIds.length > 0 ? source?.identity : undefined,
  );
  const key = nowPlayingWireKey(playing, sound);
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const soundRef = useRef(sound);
  soundRef.current = sound;
  /** The last sound key each computer was told the content of. */
  const soundToldRef = useRef(new Map<string, string>());

  /**
   * What each of this machine's players was last seen doing.
   *
   * Every player, not only the one on the bar: the fall-through that made the
   * loop is the bar moving to a player it was not describing, and the answer
   * to "was that one already playing?" has to have been recorded while
   * something else held the bar.
   */
  const startedRef = useRef(false);
  startedRef.current = startedHere(seenRef.current, source);

  // Stable: it reads everything through refs.
  const withSound = useCallback(
    (peerId: string): { sound?: IRemoteSongSoundWire } => {
      const wire = soundForPeer(soundRef.current, soundToldRef.current, peerId);
      return wire ? { sound: wire } : {};
    },
    [],
  );

  // Peer ids never contain a newline: they are the transport's own tokens.
  const peerKey = [...peerIds].sort().join('\n');
  /** The computers that have heard the description as it stands. */
  const toldRef = useRef(new Set<string>());
  const lastKeyRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    const ids = peerKey === '' ? [] : peerKey.split('\n');
    const told = toldRef.current;
    [...told].forEach((id) => {
      if (!ids.includes(id)) {
        told.delete(id);
        soundToldRef.current.delete(id);
      }
    });
    // A new description goes to every computer, and only a new description
    // can carry a press. A computer that arrives — a reconnection under a new
    // peer id among them — hears the description as it stands and never the
    // press: `startedHere` has seen this player playing since, and the
    // computer already linked heard it the first time.
    const changed = lastKeyRef.current !== key;
    lastKeyRef.current = key;
    (changed ? ids : ids.filter((id) => !told.has(id))).forEach((peerId) => {
      told.add(peerId);
      window.electron.ipcRenderer
        .sendRemoteAudioLanSignal({
          peerId,
          signal: {
            kind: 'now-playing',
            playing: playingRef.current,
            // Absent unless it is true: a computer two versions older reads a
            // message it does not understand the same way it always has, and
            // a message that says nothing about a press is the safe one.
            ...(changed && startedRef.current ? { started: true } : {}),
            ...withSound(peerId),
          },
        })
        .catch(() => undefined);
    });
  }, [key, peerKey, withSound]);

  // The one-player switch follows across the links: changed here, it goes to
  // every linked computer; changed on one, it goes on to the others and never
  // back where it came from (`singlePlayer.ts`). With the description as it
  // stands, because a now-playing message without one says this computer's
  // bar is empty.
  const peerIdsRef = useRef<readonly string[]>([]);
  peerIdsRef.current = peerKey === '' ? [] : peerKey.split('\n');
  useEffect(
    () =>
      onSinglePlayerChange((singlePlayer, fromLink) => {
        peerIdsRef.current
          .filter((peerId) => peerId !== fromLink)
          .forEach((peerId) => {
            window.electron.ipcRenderer
              .sendRemoteAudioLanSignal({
                peerId,
                signal: {
                  kind: 'now-playing',
                  playing: playingRef.current,
                  singlePlayer,
                  // Every now-playing message says the song's sound: one
                  // without it says the song has none.
                  ...withSound(peerId),
                },
              })
              .catch(() => undefined);
          });
      }),
    [withSound],
  );

  // After the send, and on every render rather than on a change: a player
  // that starts while another holds the bar sends no message, and it is
  // exactly that player's state the next press test is asked about.
  useEffect(() => {
    const seen = seenRef.current;
    (Object.keys(sources) as TPlaybackOwner[]).forEach((owner) => {
      const entry = sources[owner];
      if (entry) {
        seen.set(owner, entry.isPlaying);
      }
    });
  });

  const performRef = useRef<(command: TRemoteTransportCommand) => void>(
    () => undefined,
  );
  performRef.current = (command) => {
    performLocalTransport(sourceRef.current, command);
  };
  // Stable, so the signal handler that calls it need not re-subscribe.
  const performTransportRef = useRef((command: TRemoteTransportCommand) =>
    performRef.current(command),
  );
  return performTransportRef.current;
};

export default useRemoteNowPlayingBroadcast;
