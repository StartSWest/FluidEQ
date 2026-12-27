/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What passes between the library player and the native mirror
 * (`nativeMirror.ts`): the state the player hands over on every render, and
 * the three things it can ask of the mirror.
 */
import type { IPlayingDeck } from '../../common/libraryPlaysOn';
import { TCrossfadeCurve } from '../../common/dsp/chain';
import { ICrossfadeShape } from '../../common/dsp/crossfadeShape';

/** What the mirror needs from the player, and nothing more. */
export interface INativeMirrorState {
  /** The file on disk, or undefined when nothing is cued. */
  mediaPath: string | undefined;
  isPlaying: boolean;
  positionMs: number;
  /**
   * The track the queue will move to next, and where its music starts.
   *
   * Named to the host, which readies it on its free deck — at once, or when
   * the fade that is running ends — so that the handoff finds it decoded and
   * cued. The fade used to start with a cold load: the host was told the
   * file at the cue point, opened and decoded it, and only then began mixing
   * — a second or so late on a slow disk — so the outgoing track ran out
   * before its fade-out did and stopped dead (Ivan, 2026-09-22: "micro cuts
   * when changing one file for another"). A press on Next lands on the
   * readied deck too, which is what makes it instant.
   */
  upcoming?: { path: string; startPositionMs: number };
  /**
   * The fade to use if the track changes under us. Absent means cut.
   *
   * Handed over as state rather than called as an event, and that is the whole
   * correctness of the handoff. The player used to call a `crossfade` method at
   * the moment it started the element fade — but by then it had already set the
   * new track, React had already re-rendered, and `sync` had already run and
   * cued that track as a CUT on the audible deck. Two mechanisms raced over one
   * handoff and the cut won every time. There is one mechanism now: the track
   * change IS the cue.
   */
  transition?: {
    durationMs: number;
    curve: TCrossfadeCurve;
    shape: ICrossfadeShape;
    /** Cue the incoming deck here before it becomes audible. */
    startPositionMs?: number;
  };
  /**
   * A change of track is cued at `positionMs`, rather than at the track's
   * start.
   *
   * The Library's position belongs to the track it replaced on the tick that
   * changes it (see `nextStep`), so it never sets this. The Karaoke does: its
   * one change of file inside a song is the backing track replacing the mix
   * once the song has been separated, and that keeps its place — the song
   * went on, only what it is made of changed. A new song writes its position
   * to zero before its file is known, so it starts at the top all the same.
   */
  followPosition?: boolean;
  /**
   * A change of track to this one is cued here, rather than at its start: a
   * song the listener goes back to mid-way (`useSurpriseReturn`). Said of the
   * track itself, so unlike `positionMs` it never belongs to the one it
   * replaced, and it counts through a fade as well as a cut.
   */
  resumeMs?: number;
  /**
   * The path the track on the deck had before a tag write renamed it. A
   * change of `mediaPath` from exactly this path is no change of track: the
   * host already plays the file from its new name, at the same second, put
   * back there by main after the write (`deckRelease.ts`), so the mirror
   * only takes the new name. A deck found empty (main logs why) is loaded
   * as any change of track is.
   */
  renamedFrom?: string;
  /**
   * The level the host plays at and a layer on the deck in use, for a player
   * that has a fader of its own. Absent is the Library's: full level, no
   * layer — the system's fader is its only one (`nativeMirrorMix.ts`).
   */
  mix?: INativeMirrorMix;
}

/** What `nativeMirrorMix.ts` keeps the host at. */
export interface INativeMirrorMix {
  /** The listener volume, 0 to 1, applied ahead of the rack. */
  volume: number;
  /**
   * A second file on the deck in use, in lockstep with it: the Karaoke's
   * separated voice over its backing track. Only for a host that says it
   * plays layers (`INativeTransport.supportsLayers`).
   */
  layer?: {
    path: string;
    /** The deck's own file's gain: the backing fader. */
    deckGain: number;
    /** The layer's gain: the guide-vocal fader. */
    gain: number;
  };
}

export interface INativeMirror {
  /**
   * Record what the player wants the host to be doing, and bring it there.
   *
   * Called on every render. Returns at once: the host is brought in line by
   * one worker, a step at a time, and a call that changed nothing it cares
   * about sends nothing.
   */
  sync: (state: INativeMirrorState) => void;
  /**
   * Move the playhead, because the listener asked — addressed to the deck that
   * is audible once the steps ahead of it have run.
   *
   * The scrubber used to reach the host only by accident: it set the muted
   * element's `currentTime`, and the drift check in `sync` noticed on some
   * later render and forwarded it. That check exists to SUPPRESS seeks — its
   * threshold is half a second — so every drag shorter than that was
   * discarded in silence, and the ones that survived arrived a render late. A
   * command the user gave is not drift and must not be inferred from it.
   *
   * Settles with whether the host took it, once the host has answered: the
   * bar holds the asked-for position until then (`pendingSeek.ts`). A seek
   * overtaken by a newer one, or by a change of track, settles false unsent.
   */
  seek: (positionMs: number) => Promise<boolean>;
  /**
   * Hand the audio back to the element path.
   *
   * `resume` is what the LISTENER wants, and it has to be passed in because
   * the mirror cannot infer it. Handing back happens for two opposite reasons:
   * the DSP switch going off mid-track, where the elements must pick the music
   * up and carry on — and the listener pressing Stop or Pause, where starting
   * them is the bug this parameter exists to prevent (`mirrorElements.ts`).
   *
   * Answers where the host had got to, in seconds, when it could say.
   */
  release: (resume: boolean) => number | undefined;
}

/** What only some players need from the mirror; the Library's by default. */
export interface INativeMirrorOptions {
  /** See `muteForMirror`: where a deck's claim on the track is said. */
  claimSource?: (positionSeconds: number) => void;
  /**
   * Where the host had got to, in seconds, for the elements to pick up from
   * when the host lets the track go; undefined when nothing says.
   */
  readHostPosition?: () => number | undefined;
  /**
   * The host could not take the track — a file it cannot open, or a start it
   * could not prepare — and the elements have it back. The Library needs no
   * word of it: its element was already playing, muted, and is audible the
   * moment it is unmuted. The Karaoke never starts its element while the host
   * is expected (that would be a burst of the song through Chromium ahead of
   * every host start), so it has to be told to start it.
   */
  onTrackRefused?: () => void;
  /**
   * Whether the rack's placement is held for this player's track — from the
   * start it prepared until it truly lets go, paused or not
   * (`mirrorPlacement.ts`).
   */
  onPlacement?: (held: boolean) => void;
  /**
   * A song the host is playing for the page before this one (`takeOver.ts`):
   * read at the first track wanted, and taken as it is found when it is that
   * one. `onTaken` says that it has been looked at, and is no longer to be had.
   */
  takeOver?: () => { deck: IPlayingDeck } | undefined;
  onTaken?: () => void;
  /**
   * The file the host's clock is about: named once the host holds the track
   * the player wants, undefined while a change of track is on its way and
   * while the host holds nothing. Telemetry carries no file, and until the
   * host has the new track its position is the previous one's.
   */
  onClockTrack?: (mediaPath: string | undefined) => void;
}
