/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The native engine, and the clock it hands back.
 *
 * `useNativeBackend` answers `undefined` unless the host is the selected
 * engine, so everything below it is a branch rather than a flag somebody has
 * to remember to check — there is nothing to call by accident.
 *
 * The clock is the part worth reading twice. While a deck holds a track, the
 * position and duration come from the engine MAKING the sound; the element is
 * muted, paused, and holding its file only as a fallback. Before that — engaged
 * but with nothing loaded — there is no host clock to read and the element is
 * still the authority, which is what `hasSource` distinguishes.
 *
 * Reading both at once is what cost an evening: a deck cued at the position the
 * PREVIOUS track had reached played from the middle while the seek bar read
 * zero, because each side was telling the truth about a different player.
 */
import {
  MutableRefObject,
  useCallback,
  useReducer,
  useRef,
  useState,
} from 'react';
import { IDspSettings } from '../../../common/dsp/chain';
import { ILibraryTrack } from '../../../common/library/types';
import {
  type IDspNativeTransport,
  readDspNativeTransport,
  useDspNativeTransport,
} from '../../dsp/store';
import {
  IPendingSeek,
  holdSeek,
  seekAnswered,
  seekSettled,
} from './pendingSeek';
import { MIN_LEAD_IN_TRIM_MS } from '../../../common/library/normalization';
import { useQuietWhileEngaging } from '../../dsp/hostResidency';
import { useMuteWhileEngaging } from '../../dsp/mirrorElements';
import { endTakeOver, readTakeOver } from '../../dsp/takeOver';
import {
  useNativeBackend,
  useNativeDeviceGeneration,
  useNativeMirror,
  useNativeTransport,
} from '../../dsp/useNativeBackend';

export interface IPlayerEngine {
  /** True while a native deck holds a track, so its clock is the real one. */
  hostOwnsTransport: boolean;
  hostOwnsTransportRef: MutableRefObject<boolean>;
  /** Move the audible deck's playhead. See `seekHost`. */
  seekHost: (positionMs: number) => void;
  /** The deck reached the end of its file. */
  hostEnded: boolean;
  /** The clock of whichever engine is playing. */
  publishedPositionMs: number;
  publishedDurationMs: number;
  /** Fired for at most one track. */
  endedTrackRef: MutableRefObject<string | undefined>;
  /**
   * The song the host's clock and `hostEnded` describe, while the host owns
   * the transport. See `hostClockTrackOf`.
   */
  hostClockTrackId: string | undefined;
}

/**
 * The player's song, once the host's clock describes it; nothing before.
 *
 * Telemetry names no file, so the host's position, duration and end are the
 * song the mirror has finished bringing it to (`onClockTrack`). Until the
 * host has the new song they are still the one it had before — and an end
 * judged by them was judged for the wrong song: "It's Gonna Be Me" (3:11),
 * pressed while another song played at 4:10, read as already past its end,
 * and the player handed over at once to the first song Keep playing had
 * drawn under it (Ivan, 2026-11-24).
 *
 * AND ONLY FROM A READING THAT ARRIVED AFTER THE MIRROR NAMED IT. The mirror
 * names the song when the host answers the step that brought it, and at that
 * moment the transport still holds the last frame of the song before:
 * telemetry is a separate stream, and the next frame is the first one taken
 * after the step (both reach the window in the order the host wrote them). A
 * crossfade's handover read that frame as the new song's — the old song's
 * position two seconds from the old song's end — judged the new song to be
 * ending, and handed over again at once. Every second song of an album was
 * skipped while Crossfade was on, the queue itself in order (Ivan,
 * 2026-12-02: Five For Fighting's American Town played 1, 3, 5, 7, 8, 9, 11;
 * Earth, Wind & Fire's Ultimate "jumping"). `namedOver` is the frame the
 * transport held when the song was named; a reading is the song's once it is
 * a different frame.
 */
export const hostClockTrackOf = (
  hostClock: IHostClock,
  reading: IDspNativeTransport,
  track: Pick<ILibraryTrack, 'id' | 'path'> | undefined,
): string | undefined =>
  track !== undefined &&
  hostClock.path === track.path &&
  reading !== hostClock.namedOver
    ? track.id
    : undefined;

/** The song the mirror named the host's clock for, and the frame the
 * transport held as it did (`hostClockTrackOf`). */
export interface IHostClock {
  path: string | undefined;
  namedOver: IDspNativeTransport | undefined;
}

export const usePlayerEngine = (options: {
  dspSettings: IDspSettings;
  audioElements: readonly HTMLAudioElement[];
  track: ILibraryTrack | undefined;
  isPlaying: boolean;
  /** The element's own clock, used until a deck has something. */
  positionMs: number;
  durationMs: number;
  /**
   * The track the queue moves to next, for the host to hold primed, with
   * its measured lead-in — trimmed here by the same rule as the current
   * track's, so the primed deck is cued exactly where the handoff would cue
   * it.
   */
  upcoming?: { path: string; leadInMs: number };
  /** The path the song on the deck had before a tag write renamed it
   * (`useSongAcrossRenames`). */
  renamedFromPath?: string;
  /** Where the song on the deck picks up, for one gone back to mid-way
   * (`useSurpriseReturn`). */
  resumeMs?: number;
}): IPlayerEngine => {
  const {
    dspSettings,
    audioElements,
    track,
    isPlaying,
    positionMs,
    durationMs,
    upcoming,
    renamedFromPath,
    resumeMs,
  } = options;

  /**
   * The native engine, shadowing this player — and now the default one.
   *
   * Deliberately a SHADOW rather than a replacement, which is what it stays
   * after becoming the default. The elements above keep every job they have —
   * position, events, the queue's advance, the crossfade's cue point — and are
   * muted, while the host is told the same file at the same position. A host
   * that cannot start leaves the elements unmuted, so library playback remains
   * available unchanged while the DSP rack is visibly unavailable.
   *
   * `useNativeBackend` answers `undefined` until the native engine has actually
   * engaged, so there is nothing here to call early or on the browser path.
   */
  /**
   * THE TRACK, NOT THE TRANSPORT.
   *
   * This used to be `isPlaying && track?.kind === 'audio'`, so every pause tore
   * the engine down and every play built it again — and pressing pause is not a
   * rare event. That one `isPlaying` is what made the whole rack feel broken:
   *
   *  - The supervisor spawned and killed processes on every transport change,
   *    and a start arriving mid-handshake used to be answered "not ready",
   *    which made the incoming controller kill the host it had just asked for.
   *  - Tearing the mirror down hands the audio back to the elements, so for a
   *    moment the element and the host both play the same file a few
   *    milliseconds apart. That is a comb filter, and it is what "it kills the
   *    bass" was.
   *  - Switching to Karaoke or Online Media pauses the Library, which took the
   *    engine with it and left the player rebuilding itself on the way back.
   *
   * Having a track is the stable fact. A paused deck is a loaded deck, and the
   * host is simply told to pause — which the mirror already does from
   * `isPlaying`. The engine's lifetime now follows what there is to play, not
   * whether it is playing this instant, and the resident process is bounded by
   * the Library provider's own off-tab lease rather than by the pause button.
   */
  /**
   * And only while the host is the Library's to drive: the Karaoke borrows
   * it while it plays, or while its tab is in front with a song and nothing
   * of the Library's is playing (`hostLease.ts`). Lent, the engine lets go
   * exactly as it does when the track goes away; given back, it engages and
   * cues the track again where the host had left it. The lease is the hook's
   * to read: the want alone, apart from it, is what keeps the host running
   * across the handover (`hostResidency.ts`).
   */
  const nativeBackend = useNativeBackend(dspSettings, track?.kind === 'audio');
  // The element a press of Play starts while the host is still being handed
  // over from the Karaoke stays quiet until the host has the track.
  useMuteWhileEngaging(audioElements, useQuietWhileEngaging('library'));
  // And the mirror re-cues when the host moves to a different endpoint.
  useNativeDeviceGeneration(nativeBackend);
  /**
   * One clock, and it belongs to whatever is audible.
   *
   * While the host is playing, the element is muted and its position is a
   * second decode of the same file kept only to be a clock. Reading both is
   * what let a track cued at the previous one's position play from the middle
   * with the bar at zero: each was right about a different player.
   *
   * `hasSource` rather than "is the native engine on", because the host has a
   * clock only once a deck holds something. Between engaging and the first
   * load there is nothing to read, and the element is still the authority.
   */
  const hostTransport = useDspNativeTransport();
  const hostOwnsTransport = hostTransport.hasSource;
  /**
   * Where the listener just asked to be, until the host's clock can be
   * believed again: let go on the first reading after the host has answered
   * the seek, or at once if it refused it — `pendingSeek.ts` says why not on
   * the first reading that moves. A refusal arrives between renders, so it
   * asks for one.
   */
  const pendingSeekRef = useRef<IPendingSeek | undefined>(undefined);
  const [, seekRefused] = useReducer((count: number) => count + 1, 0);
  if (
    pendingSeekRef.current &&
    seekSettled(
      pendingSeekRef.current,
      hostTransport.positionSeconds,
      hostOwnsTransport,
    )
  ) {
    pendingSeekRef.current = undefined;
  }
  const clockPositionMs = hostOwnsTransport
    ? hostTransport.positionSeconds * 1_000
    : positionMs;
  const publishedPositionMs =
    pendingSeekRef.current?.targetMs ?? clockPositionMs;
  // A duration of zero means the decoder could not say, which is legal — the
  // element's own answer is better than none.
  const publishedDurationMs =
    hostOwnsTransport && hostTransport.durationSeconds > 0
      ? hostTransport.durationSeconds * 1_000
      : durationMs;
  const hostOwnsTransportRef = useRef(hostOwnsTransport);
  hostOwnsTransportRef.current = hostOwnsTransport;
  /** Fired for at most one track; see the effect beside `handleEnded`. */
  const endedTrackRef = useRef<string | undefined>(undefined);
  const measuredLeadInMs = track?.normalization?.edges?.leadInMs ?? 0;
  const [hostClock, setHostClock] = useState<IHostClock>({
    path: undefined,
    namedOver: undefined,
  });
  const mirrorSeek = useNativeMirror(
    nativeBackend,
    audioElements,
    {
      mediaPath: track?.path,
      renamedFrom: renamedFromPath,
      resumeMs,
      isPlaying,
      positionMs,
      upcoming:
        upcoming === undefined
          ? undefined
          : {
              path: upcoming.path,
              startPositionMs:
                upcoming.leadInMs >= MIN_LEAD_IN_TRIM_MS
                  ? upcoming.leadInMs
                  : 0,
            },
      /**
       * The fade the mirror should use if the track changes under it.
       *
       * Passed as state rather than called as an event: the player sets the new
       * track, React re-renders, and the mirror sees the change on the very next
       * sync — which is exactly when the fade should start. A method called
       * afterwards always arrived to find the track already cued as a cut.
       */
      transition: dspSettings.crossfade.enabled
        ? {
            durationMs: dspSettings.crossfade.durationMs,
            curve: dspSettings.crossfade.curve,
            shape: dspSettings.crossfade.shape,
            startPositionMs:
              measuredLeadInMs >= MIN_LEAD_IN_TRIM_MS ? measuredLeadInMs : 0,
          }
        : undefined,
    },
    {
      takeOver: readTakeOver,
      onTaken: endTakeOver,
      onClockTrack: (path) =>
        setHostClock({ path, namedOver: readDspNativeTransport() }),
    },
  );
  /**
   * The clock comes from the engine making the sound. See `hostTransport`.
   *
   * Called AFTER the mirror, and the order is the point: React tears a
   * component's effects down in the order they were declared, and this one's
   * teardown empties the transport store. The mirror's reads the host's last
   * position from that store to hand the element back at it (`release`), so
   * it has to run first — the other way round, every engine let go handed
   * its track back at the place the host first took it, minutes behind.
   */
  useNativeTransport(nativeBackend);

  /**
   * The scrubber's route to the deck that is making the sound.
   *
   * The position it will read back is claimed here, in the same call that
   * sends the command — before the round trip rather than after it, because
   * the whole point is to have an answer DURING the trip — and released by
   * the host's answer, never by a clock tick that beat the answer back.
   */
  const seekHost = useCallback(
    (nextPositionMs: number) => {
      const pending = holdSeek(Math.max(0, nextPositionMs));
      pendingSeekRef.current = pending;
      mirrorSeek(pending.targetMs)
        .then((applied) => {
          // A later seek has the bar; this answer is about an earlier one.
          if (pendingSeekRef.current !== pending) {
            return undefined;
          }
          // Against the last reading that ARRIVED, read from the store
          // rather than from a render — the one after it is the truth.
          pendingSeekRef.current = seekAnswered(
            pending,
            applied,
            readDspNativeTransport().positionSeconds,
          );
          if (pendingSeekRef.current === undefined) {
            seekRefused();
          }
          return undefined;
        })
        .catch(() => undefined);
    },
    [mirrorSeek],
  );

  return {
    hostOwnsTransport,
    hostOwnsTransportRef,
    seekHost,
    hostEnded: hostTransport.ended,
    publishedPositionMs,
    publishedDurationMs,
    endedTrackRef,
    hostClockTrackId: hostClockTrackOf(hostClock, hostTransport, track),
  };
};
