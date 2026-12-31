/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { useSyncExternalStore } from 'react';
import type { ISongIdentity } from 'common/songIdentity';
import type { IRemoteLibrarySong } from 'common/remoteAudio';
import {
  isOwnMusic,
  noteShown,
  resetLastShown,
  type TOwnOwner,
} from './lastShown';
import { getPlaybackOwner, type TPlaybackOwner } from './playbackOwner';
import pickTransportOwner from './transportRouting';

/**
 * What a player tells the bar at the foot of the window about itself.
 *
 * The bar is one control for the whole app, and what it drives depends on
 * which tab is open — the library's queue, the karaoke session, or whatever
 * page the Media tab has loaded. Those three live in different branches of
 * the tree and one of them is a `<webview>` we do not own, so the bar cannot
 * reach into them. They describe themselves here instead, and the bar renders
 * whichever description is current.
 *
 * Deliberately the smallest thing a transport needs and no more. The library's
 * own bar keeps its cover art, its format readout, its shuffle and repeat —
 * that one is rendered from the library player directly, because it has more
 * to say than any other source does. This shape is what the *other* sources
 * can honestly fill in.
 */
export interface ITransportSource {
  owner: TPlaybackOwner;
  /** What is playing. A song title, a video's page title. */
  title: string;
  /** The line under it, if there is one worth showing. */
  subtitle?: string;
  /**
   * A cover, already resolved to a URL this source owns the lifetime of.
   *
   * Absent is not "no picture": the bar draws the same generated tile the
   * library draws for a track with no artwork, from the title. Every bar has
   * a cover in the same place, whichever tab drew it.
   */
  artworkUrl?: string;
  isPlaying: boolean;
  /**
   * Keep this player's engine mounted through a confirmed queue handoff.
   *
   * Distinct from `isPlaying`: the bar must show Pause only while sound exists,
   * but an ended item can have a next item already being prepared. No player
   * should be destroyed in that gap.
   */
  retainWhenHidden?: boolean;
  positionMs: number;
  durationMs: number;
  toggle: () => void;
  /** False for a loaded item the player cannot play. Defaults to available. */
  canToggle?: boolean;
  /** Stop and return to the beginning without withdrawing the loaded source. */
  stop?: () => void;
  /** Absent where the source cannot seek — a page we can only ask to play or
   * pause has no playhead to move. */
  seek?: (positionMs: number) => void;
  /**
   * Move the playhead by a step, for a source that will not say where it is.
   *
   * The Media tab's page and the machine's own players both take "five
   * seconds on from wherever you are", and neither reports a position often
   * enough for the bar to work that out itself: the guest is sampled every
   * few seconds, and Windows publishes a position only when a player thinks
   * to republish one. A relative step is the honest shape for both, and where
   * a source has one the skip buttons use it rather than doing arithmetic on
   * a stale number.
   */
  nudge?: (deltaMs: number) => void;
  /**
   * The queue either side, where there is one.
   *
   * Absent for a karaoke session. A web player publishes only the controls its
   * loaded page actually exposes, and another program publishes only commands
   * Windows says it accepts — a button that answers nothing is worse than a
   * button that is not offered.
   */
  next?: () => void;
  previous?: () => void;
  /**
   * Surprise me: a song from the whole library, now. Only the Library has
   * one; the taskbar's preview window offers it while the Library plays.
   */
  surprise?: () => void;
  /** Karaoke's matching arrows go to this song's start/end. */
  navigation?: 'boundaries';
  /**
   * This context's own controls, drawn inside the bar in place of the plain
   * play button.
   *
   * One wrapper, and the options change with the tab. Karaoke's transport is
   * not a play button — it has the mix faders, the jump-to-start and
   * jump-to-end, the pitch tone — and reducing it to play/pause on the way
   * into a shared bar would be taking those away from the tab that needs
   * them. It hands over the row it already draws instead, and the bar puts it
   * where its own buttons would have gone.
   *
   * A flag and not the element itself: the tab portals its controls into the
   * space the bar keeps for them — see `transportSlot` for why the element
   * cannot travel through here.
   */
  hasOwnControls?: boolean;
  /**
   * What this is, for the app to remember it by.
   *
   * Optional because a source can honestly have none — a page with no title,
   * a player that registered and loaded nothing. Absent means this is not a
   * thing worth filing a correction under, and the recorder skips it.
   */
  identity?: ISongIdentity;
  /**
   * The Library alone: what a linked computer is told about the song beyond
   * its title and artist, for its Auto EQ to find the song and its album in
   * its own Library (`remoteLibrarySongOf`). Absent for every other player.
   */
  librarySong?: IRemoteLibrarySong;
  /**
   * Where the sound is coming from, for a source that is not this machine's.
   *
   * The name of the computer sending over the LAN link. The bar's third line
   * spends it, so that with two senders connected the line says which one
   * this is rather than only that it is somewhere else.
   */
  origin?: string;
  /**
   * How far behind that computer's sound plays here, in milliseconds, for a
   * source from another computer — said on the bar's third line beside its
   * name (Ivan, 2026-10-02). An average that moves only when the delay
   * really does (`useIncomingDelays.ts`), so the bar is not redrawn with
   * every reading.
   */
  delayMs?: number;
}

const listeners = new Set<() => void>();

/**
 * One description per player, not one for the app.
 *
 * The bar belongs to the page it is under: open Karaoke and it drives the
 * karaoke session, open Media and it drives the page. Only a tab with nothing
 * loaded falls back to whatever is actually making sound, so a song started
 * in the library can still be paused from anywhere. Keeping a single
 * description would make that impossible — the last tab to publish would own
 * the bar on every other tab.
 */
let sources: Partial<Record<TPlaybackOwner, ITransportSource>> = {};

/**
 * The recorder's narrow view of those sources.
 *
 * Position changes several times a second; song identity and play state do
 * not. Keeping a stable snapshot for the latter prevents the recorder host in
 * `AppContent` from re-rendering the entire application for a seek-bar tick.
 */
export type TTransportIdentitySources = Partial<
  Record<
    TPlaybackOwner,
    Pick<ITransportSource, 'identity' | 'isPlaying' | 'retainWhenHidden'>
  >
>;

let identitySources: TTransportIdentitySources = {};

const sameIdentity = (
  current: ISongIdentity | undefined,
  next: ISongIdentity | undefined,
): boolean =>
  current?.key === next?.key &&
  current?.alias === next?.alias &&
  current?.title === next?.title &&
  current?.artist === next?.artist &&
  current?.source === next?.source;

/**
 * Whose sound the bar last showed playing.
 *
 * The bar on a tab that is not a player — the EQ, Voicing, Config — is
 * whatever was last being listened to, and this is how it is known. It moves
 * only when something plays and the bar shows it playing: a player that
 * merely describes itself — the Media tab loading a page, Karaoke opening a
 * session, the library restoring a queue — does not take the bar from the
 * song somebody paused (Ivan, 2026-09-24: "we need to keep last thing was
 * playing on the bar always unless there is a new thing that plays").
 *
 * Every owner counts while it is there, the machine's own players and another
 * computer's included ("and for system audio metadata same"; "other pc can be
 * sender their metadata too"): a paused browser tab keeps the bar on a page
 * that is not a player for as long as Windows still lists it.
 *
 * ONLY THE LISTENER'S OWN IS WRITTEN DOWN, AND ONLY IT OUTLIVES ITS PLAYER
 * (`TOwnOwner`, Ivan 2026-10-26). Another program, another computer or a
 * Media page borrows the bar while it plays and hands it back when its player
 * withdraws: `clearTransportSource` puts back the listener's own last owner,
 * which is what is kept in storage across restarts, so the answer survives
 * the one moment it is least obvious — the app opening with nothing described
 * yet. That stored name decides which of the Library and Karaoke is mounted
 * at launch to restore itself (`usePlayerMounts.ts`); a source that never
 * arrives is never drawn as live, because `pickTransportOwner` reads the
 * register rather than this, and what the bar shows in its place is
 * `lastShown`.
 */
const LAST_OWNER_KEY = 'fluideq.transport.lastOwner';

/**
 * Whose song of the listener's own was on the bar when this app last closed,
 * straight from storage.
 *
 * Distinct from `useLastTransportOwner` only in when it can be asked: that
 * one reads the module's copy below, which needs a render and a subscription
 * to reach. The question a startup has to ask is this same one — who was
 * using this last time — and it has to be answerable before any player
 * exists, because the answer is what decides whether one is mounted at all.
 * See `usePlayerMounts.ts`.
 */
export const readRememberedTransportOwner = (): TOwnOwner | undefined => {
  try {
    const stored = window.localStorage.getItem(LAST_OWNER_KEY);
    return isOwnMusic(stored) ? stored : undefined;
  } catch {
    return undefined;
  }
};

/**
 * The stored owner as the window opens, with whatever may not stay removed:
 * builds before 2026-10-26 wrote `system`, `remote` and `media` here too, and
 * a launch that found one mounted the Media page to describe itself on the bar
 * — the title of a video from the previous session, on the first frame.
 */
const rememberedAtLaunch = (): TOwnOwner | undefined => {
  const owner = readRememberedTransportOwner();
  if (owner === undefined) {
    try {
      window.localStorage.removeItem(LAST_OWNER_KEY);
    } catch {
      // Nothing can be read or removed; nothing will be shown either.
    }
  }
  return owner;
};

/** The listener's own last owner — the stored one. See `lastOwner`. */
let ownOwner: TOwnOwner | undefined = rememberedAtLaunch();

let lastOwner: TPlaybackOwner | undefined = ownOwner;

/**
 * Who most recently reported `isPlaying: true`, kept alive across the pause
 * that follows.
 *
 * Distinct from `lastOwner` above: that one is what the bar showed playing,
 * so a browser tab playing under a library song never takes it, and the
 * listener's own outlives a restart. This is for a recorder rather than a bar —
 * `nowPlayingIdentity.ts`'s `pickPlayingIdentity` is the only reader — and
 * wants any source that reported playing, for this window only.
 *
 * `lastPlayingKey` guards it against a stale identity: a player can describe
 * a newly cued track without ever pressing play again, and without the
 * guard that cue would be reported as "paused" on a song it never touched.
 * Both are reset the moment this owner's own description stops matching
 * what was last playing, so `useLastPlayingOwner`'s bare owner is always
 * safe to trust — its consumer never needs the key at all.
 */
let lastPlayingOwner: TPlaybackOwner | undefined;
let lastPlayingKey: string | undefined;

/**
 * Whose play began last, of every source there is, whoever has gone on
 * playing under it since. See `useLastStarted`.
 */
let lastStarted: TPlaybackOwner | undefined;

const publish = (next: Partial<Record<TPlaybackOwner, ITransportSource>>) => {
  sources = next;
  listeners.forEach((listener) => listener());
};

/**
 * Describe this player to the bar.
 *
 * Called on every change a transport can show — position included, which is
 * several times a second — so it is deliberately a plain assignment with no
 * comparison: working out whether a snapshot is equal to the last one costs
 * more than re-rendering a bar of six buttons.
 */
export const setTransportSource = (next: ITransportSource): void => {
  const nextSources = { ...sources, [next.owner]: next };
  // WHAT THE BAR SHOWS PLAYING, ASKED OF THE BAR'S OWN RULE.
  //
  // Not simply "whoever says they are playing": a browser tab left playing
  // under a library song (the one-player switch off) says so on every Windows
  // reading while the bar shows the song, and a sender's position ticks every
  // second while the machine's own player holds the bar. Either one taking the
  // last-owner slot would flip it back and forth, and write it down each time.
  // The owner `pickTransportOwner` puts on a tab-less bar, when that owner is
  // playing, is the one somebody is listening to.
  //
  // Position republishes this source several times a second. Writing the same
  // owner through synchronous localStorage on every tick made a UI-only clock
  // wait on persistent storage; the preference changes only when the owner does.
  const onTheBar = pickTransportOwner(
    undefined,
    nextSources,
    getPlaybackOwner(),
    lastOwner,
  );
  const ownerChanged =
    onTheBar !== undefined &&
    onTheBar !== lastOwner &&
    nextSources[onTheBar]?.isPlaying === true;
  if (ownerChanged) {
    lastOwner = onTheBar;
    if (isOwnMusic(onTheBar)) {
      ownOwner = onTheBar;
      try {
        window.localStorage.setItem(LAST_OWNER_KEY, onTheBar);
      } catch {
        // The preference then lasts as long as the window, which is what it
        // did before it was written down at all.
      }
    }
  }
  // The words and the picture of the last thing played follow that owner's
  // description, paused or playing, so the bar that stands in for it after
  // the player has gone says what the live bar said last — for a song of the
  // listener's own, which is all `noteShown` keeps.
  const shown = lastOwner === undefined ? undefined : nextSources[lastOwner];
  if (shown !== undefined && (ownerChanged || lastOwner === next.owner)) {
    noteShown(shown);
  }
  const currentIdentity = identitySources[next.owner];
  if (
    currentIdentity?.isPlaying !== next.isPlaying ||
    currentIdentity?.retainWhenHidden !== next.retainWhenHidden ||
    !sameIdentity(currentIdentity?.identity, next.identity)
  ) {
    identitySources = {
      ...identitySources,
      [next.owner]: {
        identity: next.identity,
        isPlaying: next.isPlaying,
        retainWhenHidden: next.retainWhenHidden,
      },
    };
  }
  if (next.isPlaying && currentIdentity?.isPlaying !== true) {
    lastStarted = next.owner;
  }
  if (next.isPlaying) {
    lastPlayingOwner = next.owner;
    lastPlayingKey = next.identity?.key;
  } else if (
    lastPlayingOwner === next.owner &&
    next.identity?.key !== lastPlayingKey
  ) {
    // This owner has cued something else without playing it. What it was
    // last actually playing is no longer what it would resume, so there is
    // nothing left here worth reporting as paused.
    lastPlayingOwner = undefined;
    lastPlayingKey = undefined;
  }
  publish(nextSources);
};

/** Withdraw a description. Not guarded against another owner's, the way
 * `releasePlayback` has to be — each player has its own entry here, so a tab
 * unmounting can only ever take its own away.
 *
 * `lastOwner` SURVIVES THIS. It used to be wiped here whenever the owner
 * going away was the one it named, and Stop is exactly that: emptying the
 * queue leaves no track to describe, so the library withdraws itself and the
 * memory of it went with the description. `IdleTransportBarSlot` reads
 * `lastOwner` as its proof that something has ever played — the one thing
 * separating a fresh install, which gets no bar, from a machine where music
 * has been chosen — so pressing Stop did not fall back to the empty bar, it
 * took the whole foot of the window away.
 *
 * Nothing needed the wipe. `pickTransportOwner` only ever uses `lastOwner` to
 * index `sources`, and answers `undefined` for a name that is not registered,
 * so a name outliving its entry cannot put a bar on screen for a player that
 * is gone. Keeping it also makes this agree with the copy in `localStorage`,
 * which was never cleared here and therefore already outlived every stop —
 * the bar came back after a restart and not after a press of Stop, which is
 * the shape of the bug rather than a design.
 *
 * EXCEPT FOR WHAT PLAYED OUTSIDE THE LISTENER'S OWN FILES. A browser tab
 * closed, a sender that stopped, a Media page gone: the bar goes back to the
 * listener's own last song, as if the outside sound had never borrowed it,
 * and with none of those it keeps the name alone — which indexes nothing, so
 * the bar reads "Nothing playing" rather than leaving the foot of the window.
 * Nothing of the outside sound is kept anywhere to be shown in its place
 * (`lastShown.ts`).
 */
export const clearTransportSource = (owner: TPlaybackOwner): void => {
  if (sources[owner] === undefined) {
    return;
  }
  const next = { ...sources };
  delete next[owner];
  const nextIdentities = { ...identitySources };
  delete nextIdentities[owner];
  identitySources = nextIdentities;
  if (lastPlayingOwner === owner) {
    lastPlayingOwner = undefined;
    lastPlayingKey = undefined;
  }
  if (lastOwner === owner && !isOwnMusic(owner)) {
    lastOwner = ownOwner ?? lastOwner;
  }
  publish(next);
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const EMPTY: Partial<Record<TPlaybackOwner, ITransportSource>> = {};

/**
 * Whether one owner is making sound right now, for code that is not a render.
 *
 * The one-player rule lives in event handlers and subscriptions — a watcher
 * reporting that a browser tab started, a sender reporting that its song did
 * — and a hook cannot be read from there.
 */
export const isTransportPlaying = (owner: TPlaybackOwner): boolean =>
  sources[owner]?.isPlaying === true;

/** Every player that has something to show, by owner. */
export const useTransportSources = (): Partial<
  Record<TPlaybackOwner, ITransportSource>
> =>
  useSyncExternalStore(
    subscribe,
    () => sources,
    () => EMPTY,
  );

/**
 * Whether one player is playing, as a plain yes or no.
 *
 * For a component that reads nothing else of the register: a boolean snapshot
 * only changes when the answer does, where `useTransportSources` changes with
 * every position tick — four a second from the Library and Media, twenty from
 * Karaoke. The window's root read the machine's own player that way and
 * re-rendered the whole app on each tick for two flags.
 */
export const useIsTransportPlaying = (owner: TPlaybackOwner): boolean =>
  useSyncExternalStore(
    subscribe,
    () => sources[owner]?.isPlaying === true,
    () => false,
  );

/** Whether one player has a song title to show — see `useIsTransportPlaying`. */
export const useHasTransportTitle = (owner: TPlaybackOwner): boolean =>
  useSyncExternalStore(
    subscribe,
    () => Boolean(sources[owner]?.title),
    () => false,
  );

/** Song identity and play state, stable across position-only publications. */
export const useTransportIdentitySources = (): TTransportIdentitySources =>
  useSyncExternalStore(
    subscribe,
    () => identitySources,
    () => EMPTY,
  );

/** The owner of the most recent description — see `lastOwner`. */
export const useLastTransportOwner = (): TPlaybackOwner | undefined =>
  useSyncExternalStore(
    subscribe,
    () => lastOwner,
    () => undefined,
  );

/**
 * What was put on last, while it still plays: a player of ours that has gone
 * quiet and is not this one has been succeeded by it. A site quiet between
 * two videos has not, whatever else was already playing beside it: it is the
 * start that says somebody chose another thing.
 */
export const useLastStarted = (): TPlaybackOwner | undefined =>
  useSyncExternalStore(
    subscribe,
    () =>
      lastStarted !== undefined && sources[lastStarted]?.isPlaying === true
        ? lastStarted
        : undefined,
    () => undefined,
  );

/** Who last actually played — see `lastPlayingOwner`'s module comment. */
export const useLastPlayingOwner = (): TPlaybackOwner | undefined =>
  useSyncExternalStore(
    subscribe,
    () => lastPlayingOwner,
    () => undefined,
  );

/** Test seam — module state outlives a render, see `resetPlaybackOwner`. */
export const resetTransportSource = (): void => {
  sources = {};
  identitySources = {};
  ownOwner = undefined;
  lastOwner = undefined;
  lastPlayingOwner = undefined;
  lastPlayingKey = undefined;
  try {
    // Tests share one jsdom, and a remembered owner would leak from one case
    // into the next exactly as the register itself would.
    window.localStorage.removeItem(LAST_OWNER_KEY);
  } catch {
    // Nothing was stored; nothing to forget.
  }
  resetLastShown();
  listeners.forEach((listener) => listener());
};
