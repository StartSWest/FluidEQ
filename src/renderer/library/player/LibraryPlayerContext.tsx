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

/**
 * The player, held above the tab switch: its state, and the wiring between the
 * hooks that do the work.
 *
 * Nearly everything that used to be here now lives beside it — the decks, the
 * loader, the analysis, the queue, the transport, the session, the native
 * engine — and each says what it is for at the top of its own file. What is
 * left is the state those parts share, the order they have to run in, and the
 * value the rest of the app reads.
 *
 * Deliberately NOT wired to `mediaKeys.ts` / `TitlebarMediaTransport`. That
 * transport presses a Windows virtual key for whatever application is
 * currently playing system-wide and is told nothing back — see its own doc
 * comment. Routing this player's transport into it as well would make one
 * press of Play/Pause act on two players when only one was asked for, and
 * `sendMediaTransportKey` has no way to target this one specifically. The two
 * transports stay independent on purpose.
 */

import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  advanceQueue,
  currentTrackId,
  ILibraryQueue,
} from '../../../common/library/queue';
import type { ILibraryTrack } from '../../../common/library/types';
import type { TTrackRenames } from '../../../common/library/trackRenames';
import { useDspEngine } from '../../dsp/useDspEngine';
import { useDspNativeState, usePlaybackDspSettings } from '../../dsp/store';
import { usePlaybackHandoff } from '../../audio/playbackHandoff';
import { claimPlayback, releasePlayback } from '../../audio/playbackOwner';
import { useLibrary } from '../LibraryContext';
import { useLibraryTracks } from '../useLibraryTracks';
import {
  ILibraryPlayerClock,
  ILibraryPlayerContextValue,
  ILibraryPlayerSession,
} from './playerContract';
import { useDeckAudio } from './useDeckAudio';
import useDeckBookkeeping from './useDeckBookkeeping';
import useDeckLifecycle from './useDeckLifecycle';
import { useMediaEvents } from './useMediaEvents';
import { usePlaybackCommands } from './usePlaybackCommands';
import { usePlayerDecks } from './usePlayerDecks';
import { usePlayerEngine } from './usePlayerEngine';
import usePublishedTransport from './usePublishedTransport';
import {
  deckWindowIds,
  usePublishedLibraryDeck,
  type TDroppedMusic,
} from '../../player/libraryDeck';
import { usePublishedPlaylistDeck } from '../../player/playlistDeck';
import { useQueueControls } from './useQueueControls';
import { useSessionMemory } from './useSessionMemory';
import { useSurprise } from './useSurprise';
import { useSurpriseAtEnd } from './useSurpriseAtEnd';
import { useResumePoint, useSurpriseReturn } from './useSurpriseReturn';
import { useTrackAnalysis } from './useTrackAnalysis';
import { useTransportControls } from './useTransportControls';
import { useUpNext } from './useUpNext';
import useKaraokeFollowsMoves from '../../karaoke/useKaraokeFollowsMoves';
import useQueueFollowsMoves from './useQueueFollowsMoves';
import { useSongAcrossRenames } from './useSongAcrossRenames';
import { useVideoElement } from './useVideoElement';
import useTrackEnd from './useTrackEnd';
import usePlayCounter from './usePlayCounter';
import useLibraryPlaysOn from './useLibraryPlaysOn';
import {
  endTakeOver,
  giveUpTakeOver,
  readTakeOver,
  useIsTakingOver,
} from '../../dsp/takeOver';
import { useTrackLoader } from './useTrackLoader';
import { useUnplayableSkip } from './useUnplayableSkip';
import { readPlaybackMemory } from './playbackMemory';

// Re-exported so every existing importer keeps working: the contract moved,
// the module that serves it did not.
export type { ILibraryPlayerContextValue } from './playerContract';

const LibraryPlayerContext = createContext<ILibraryPlayerSession | undefined>(
  undefined,
);

const LibraryPlayerClockContext = createContext<
  ILibraryPlayerClock | undefined
>(undefined);

/**
 * The song the player last described, for the life of the window. Another
 * tab playing takes the Library's place as the last thing played, and the
 * player is disposed with the Library; built again on the way back, it
 * spent its first moments with no song while the remembered queue was read
 * back and the song looked up, and the pane said "Nothing playing", then
 * the song (Ivan, 2026-11-15: "it still shows something there before
 * showing the final song title", where DSP, which keeps the player, shows
 * the song at once). Until the queue is known again it is still this song.
 */
const lastShown: { track?: ILibraryTrack } = {};

export const LibraryPlayerProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  // The queue carries ids only; what they name is asked of the library, and
  // only for the songs the player is holding (`useLibraryTracks`).
  // `LibraryPlayerProvider` has to sit inside `LibraryProvider` for that,
  // which `App.tsx` already arranges the same way it nests every other
  // library-scoped provider.
  const { queueFiles } = useLibrary();
  // Non-null while `LibraryVideoStage` has a `<video>` registered — the
  // element every transport command reaches instead, for exactly as long as
  // the current track is a video.
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  // The app's fader, not this player's: karaoke and the Media tab read the
  // same number, so the level does not change when the tab does. Read from
  // storage rather than defaulted and corrected afterwards — the decks below
  // are built at the stored level, and a state that disagreed with them for
  // one render would put a burst of full-scale audio through them.
  // Two hidden decks, built once, kept at the listener's level. See
  // `usePlayerDecks` for why they are never rendered.
  const { audioElements } = usePlayerDecks(videoElementRef);
  const audioElementRef = useRef<HTMLAudioElement | undefined>(
    audioElements[0],
  );
  const isDisposedRef = useRef(false);
  // The DSP chain attaches here rather than in the panel that configures it,
  // because `createMediaElementSource` binds to THIS element and may be called
  // for it exactly once, ever. The panel writes settings into a store; the
  // engine reads them. Nothing about the chain is rebuilt when they change.
  //
  // Only the audio element. The video element below keeps its direct path —
  // routing it through Web Audio as well would mean a second source node and a
  // second chain for a track type the DSP was never asked to colour.
  const dspSettings = usePlaybackDspSettings();
  useDspEngine(audioElements, dspSettings);
  const dspSettingsRef = useRef(dspSettings);
  dspSettingsRef.current = dspSettings;

  const [queue, setQueue] = useState<ILibraryQueue | undefined>(undefined);
  // A song taken over as it plays is playing from the first moment
  // (`dsp/takeOver.ts`): begun as paused, the host would be told to pause it.
  const [isPlaying, setIsPlaying] = useState(
    () => readTakeOver()?.deck.isPlaying === true,
  );
  const [retainWhenHidden, setRetainWhenHidden] = usePlaybackHandoff();
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [isUnplayable, setIsUnplayable] = useState(false);

  // Re-runs the loader when Play targets the already-cued track after Stop or
  // session restore. A direct src assignment here used to bypass every piece
  // of preparation the normal track loader owns.
  const [loadRequest, setLoadRequest] = useState(0);

  // The `ended` handler is attached once per media element and must never go
  // stale, so it reads the queue through a ref rather than closing over the
  // `queue` state directly.
  const queueRef = useRef<ILibraryQueue | undefined>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const queuedTrackId = queue ? currentTrackId(queue) : undefined;
  const nextQueuedId = queue
    ? currentTrackId(advanceQueue(queue, 1))
    : undefined;
  /**
   * THE SONG ON THE DECK CHANGES ONCE THE LIBRARY HAS READ THE NEXT ONE.
   *
   * The queue moves the moment a song is pressed; what that id names comes
   * back from the store a moment later. Until it has, the player goes on
   * being the song it was — the one still sounding — rather than a song with
   * nothing known about it: the loader, keyed on the id, would otherwise run
   * for a song it could not load, silence the deck, and never run again once
   * the answer landed. A song the store says it has not got (`null`) is
   * settled too, as missing, which is what stops a removed folder's song.
   */
  const settledTrackIdRef = useRef<string | undefined>(undefined);
  const lookup = useLibraryTracks([
    ...(queuedTrackId === undefined ? [] : [queuedTrackId]),
    ...(nextQueuedId === undefined ? [] : [nextQueuedId]),
    ...(settledTrackIdRef.current === undefined
      ? []
      : [settledTrackIdRef.current]),
    ...deckWindowIds(queue),
  ]);
  if (queuedTrackId === undefined || lookup.has(queuedTrackId)) {
    settledTrackIdRef.current = queuedTrackId;
  }
  const trackId = settledTrackIdRef.current;
  /** Where the song a Surprise me was taken back to picks up. */
  const { resume, setResume } = useResumePoint(queuedTrackId);
  /** The songs read, without the ones the store has said are gone. */
  const trackById = useMemo(() => {
    const found = new Map<string, ILibraryTrack>();
    lookup.forEach((entry, id) => {
      if (entry !== null) {
        found.set(id, entry);
      }
    });
    return found;
  }, [lookup]);
  /** Which id became which as tag writes renamed songs, this session. */
  const renamesRef = useRef<TTrackRenames>(new Map());
  const { track, renamedFromPath } = useSongAcrossRenames(
    trackId ? trackById.get(trackId) : undefined,
    trackId,
    renamesRef.current,
  );

  const analysisJobRef = useRef<
    | {
        trackId: string;
        controller: AbortController;
      }
    | undefined
  >(undefined);

  /**
   * The native engine, and the clock it hands back. See `usePlayerEngine`:
   * while a deck holds a track the position comes from the engine making the
   * sound, and the element is muted, paused and held only as a fallback.
   */
  /**
   * The track the queue moves to next, for the host to hold primed on its
   * spare deck (`upcoming` in `nativeMirror.ts`) so a fade or a press on Next
   * starts on the cue and not after a load. Nothing when the queue ends or
   * repeats this track, and nothing for a video or a file that cannot play.
   */
  const upcoming = useMemo(() => {
    if (!queue || !track) {
      return undefined;
    }
    const nextId = currentTrackId(advanceQueue(queue, 1));
    const next =
      nextId !== undefined && nextId !== track.id
        ? trackById.get(nextId)
        : undefined;
    if (!next || next.kind !== 'audio' || !next.isPlayable) {
      return undefined;
    }
    return {
      path: next.path,
      leadInMs: next.normalization?.edges?.leadInMs ?? 0,
    };
  }, [queue, track, trackById]);
  const {
    hostOwnsTransport,
    hostOwnsTransportRef,
    seekHost,
    hostEnded,
    publishedPositionMs,
    publishedDurationMs,
    endedTrackRef,
    hostClockTrackId,
  } = usePlayerEngine({
    dspSettings,
    audioElements,
    track,
    isPlaying,
    positionMs,
    durationMs,
    upcoming,
    renamedFromPath,
    resumeMs:
      resume !== undefined && resume.trackId === track?.id
        ? resume.positionMs
        : undefined,
  });
  // The published playhead behind a function that never changes, so reading
  // it at a press redraws nothing (`readPositionMs` in `playerContract.ts`).
  const positionNowRef = useRef(publishedPositionMs);
  positionNowRef.current = publishedPositionMs;
  const readPositionMs = useCallback(() => positionNowRef.current, []);
  // The Library's Plays column, from the clock the transport publishes.
  const readHearing = usePlayCounter({
    trackId: track?.id,
    positionMs: publishedPositionMs,
    durationMs: publishedDurationMs,
    isPlaying,
  });
  useLibraryPlaysOn({
    queue,
    track,
    isOnHost: hostOwnsTransport && !hostEnded,
    isPlaying,
    hostClockTrackId,
    positionMs: publishedPositionMs,
    durationMs: publishedDurationMs,
    dspSettings,
    readHearing,
  });
  // The element claims fallback playback from its own `play` event. A native
  // deck has no DOM event, so its first non-ended telemetry frame is the real
  // signal that a queued handoff has begun making sound again.
  useEffect(() => {
    if (isPlaying && hostOwnsTransport && !hostEnded) {
      claimPlayback('library');
      setRetainWhenHidden(false);
    }
  }, [hostEnded, hostOwnsTransport, isPlaying, setRetainWhenHidden]);
  /** Read inside continuations that outlive the render which started them —
   * the disk read, the decode — where a captured `trackId` would name a track
   * that has since changed. */
  const trackIdRef = useRef(trackId);
  trackIdRef.current = trackId;

  /**
   * Levels and sources: the fades, the overlap and the swap to an in-memory
   * blob. One subject, and they share the state that makes them safe — see
   * `useDeckAudio`.
   */
  const {
    fadeIn,
    seekQuietly,
    startCrossfade,
    releaseBlob,
    swapBufferToBlob,
    fadeInRef,
    finishCrossfadeRef,
    naturalCrossfadeTrackRef,
    fadeFrameRef,
  } = useDeckAudio({ trackIdRef });
  /**
   * What each deck is currently doing, keyed by the deck itself. See
   * `useDeckBookkeeping` for why element and not track id.
   */
  const { elementTrackRef, freshLoadRef, programmeEdgesRef, leadInSeekRef } =
    useDeckBookkeeping();
  /**
   * Remembering what was playing, and putting it back — a cued track with
   * its playhead offered to the loader, never a window that starts making
   * noise on its own. See `useSessionMemory`.
   */
  const { pendingRestore, isQueueKnown } = useSessionMemory({
    queue,
    queueRef,
    positionMs,
    setQueue,
    setPositionMs,
  });
  /**
   * A track running out — what to do about it, when the host says it has,
   * and when to start an overlap before it does. See `useTrackEnd`.
   */
  /** Surprise me at the end of the list, set once it exists below. */
  const carryOnRef = useRef<(endedTrackId: string) => boolean>(() => false);
  // A song left playing for this page that the queue has not brought back, or
  // that the Library no longer has: stopped, and nothing waits on it.
  const isTakingOver = useIsTakingOver();
  const isSongKnown = queuedTrackId !== undefined && lookup.has(queuedTrackId);
  useEffect(() => {
    const left = isTakingOver ? readTakeOver() : undefined;
    if (
      left &&
      isQueueKnown &&
      (queuedTrackId !== left.trackId || (isSongKnown && !track))
    ) {
      giveUpTakeOver();
    }
  }, [isTakingOver, isQueueKnown, isSongKnown, queuedTrackId, track]);
  // Nor on a host that is gone: the song goes on from this page's own element,
  // as it does whenever the host cannot play it.
  const isHostGone = useDspNativeState() === 'failed';
  useEffect(() => {
    if (isHostGone) {
      endTakeOver();
    }
  }, [isHostGone]);
  const handleEnded = useTrackEnd({
    queueRef,
    setQueue,
    setIsPlaying,
    setRetainWhenHidden,
    trackIdRef,
    audioElementRef,
    endedTrackRef,
    naturalCrossfadeTrackRef,
    programmeEdgesRef,
    hostOwnsTransportRef,
    seekHost,
    hostEnded,
    hostClockTrackId,
    elementTrackRef,
    dspSettings,
    publishedPositionMs,
    publishedDurationMs,
    carryOnRef,
  });
  /**
   * What the player learns by listening to a deck. See `useMediaEvents`,
   * which is also where the reasoning about which of those statements
   * still counts now that the host owns the transport lives.
   */
  /**
   * A song whose file will not open: the list moves on past it, and the bar
   * says which (`useUnplayableSkip`). Named by the element's own track, and
   * acted on only while it is still the song shown.
   */
  const {
    skipUnplayable,
    noteTrackOpened,
    notice: unplayableNoticeState,
  } = useUnplayableSkip({
    queueRef,
    setQueue,
    setIsPlaying,
    setIsUnplayable,
    setRetainWhenHidden,
  });
  const failingTrackRef = useRef(track);
  failingTrackRef.current = track;
  const onUnplayable = useCallback(
    (failedTrackId: string) => {
      const failed = failingTrackRef.current;
      if (failed?.id === failedTrackId) {
        skipUnplayable(failedTrackId, failed.title);
      }
    },
    [skipUnplayable],
  );
  const bindMediaEvents = useMediaEvents({
    audioElementRef,
    videoElementRef,
    elementTrackRef,
    trackIdRef,
    hostOwnsTransportRef,
    freshLoadRef,
    leadInSeekRef,
    pendingRestore,
    fadeInRef,
    handleEnded,
    setPositionMs,
    setDurationMs,
    setIsPlaying,
    setRetainWhenHidden,
    setIsUnplayable,
    onUnplayable,
    onTrackOpened: noteTrackOpened,
  });

  /**
   * Video is drawn by `LibraryVideoStage`, which owns a real element; the
   * player redirects transport at it while a video is current. See
   * `useVideoElement`.
   */
  const {
    videoTrackId,
    closeVideo: hideVideoStage,
    openVideo,
    reopenVideo,
    registerVideoElement,
    activeElement,
  } = useVideoElement({
    track,
    videoElementRef,
    audioElementRef,
    bindMediaEvents,
    setIsPlaying,
  });

  /**
   * Putting a track on a deck. The largest single thing the player does,
   * and the one with the widest reach into its state — see
   * `useTrackLoader`, where that surface is named rather than implied.
   */
  /**
   * A deck's life inside this provider: bound, reachable, and torn down.
   * See `useDeckLifecycle` — the teardown is why a hot reload does not leave
   * a second song playing over the top of the first.
   */
  useDeckLifecycle({
    audioElements,
    isDisposedRef,
    finishCrossfadeRef,
    bindMediaEvents,
  });
  useTrackLoader({
    trackId,
    track,
    loadRequest,
    renames: renamesRef.current,
    audioElements,
    audioElementRef,
    dspSettingsRef,
    elementTrackRef,
    programmeEdgesRef,
    freshLoadRef,
    leadInSeekRef,
    naturalCrossfadeTrackRef,
    finishCrossfadeRef,
    fadeFrameRef,
    isDisposedRef,
    analysisJobRef,
    pendingRestore,
    fadeIn,
    releaseBlob,
    swapBufferToBlob,
    startCrossfade,
    setPositionMs,
    setDurationMs,
    setIsPlaying,
    setIsUnplayable,
    onUnplayable,
  });
  /**
   * Measuring tracks in the background — the one coming next, and the one
   * already playing when a setting asks for a number it does not have.
   * See `useTrackAnalysis`, including why they share one job.
   */
  useTrackAnalysis({
    track,
    trackId,
    queue,
    trackById,
    dspSettings,
    dspSettingsRef,
    trackIdRef,
    audioElementRef,
    elementTrackRef,
    programmeEdgesRef,
    analysisJobRef,
  });

  /**
   * What is coming, and where each of it came from — the record being
   * played through, what was added by hand, and what continuation guessed.
   * See `useUpNext`.
   */
  const {
    upNext,
    isContinuationOn,
    setIsContinuationOn,
    setAddedIds,
    addedIdsRef,
    continuedIdsRef,
    playedIdsRef,
    isGuess,
    isDrawingMore,
    isSettling: isUpNextSettling,
  } = useUpNext({
    queue,
    isQueueKnown,
    trackId,
    trackById,
    setQueue,
  });
  useKaraokeFollowsMoves();
  useQueueFollowsMoves({
    setQueue,
    setAddedIds,
    renames: renamesRef.current,
  });
  /**
   * Start, stop and suspend — the three commands that decide whether there
   * is anything playing at all. See `usePlaybackCommands`.
   */
  const {
    stop,
    pausePlayback,
    playTracks: playTracksCommand,
    toggle: toggleElement,
  } = usePlaybackCommands({
    activeElement,
    audioElements,
    queueRef,
    hostOwnsTransportRef,
    setQueue,
    setIsPlaying,
    setRetainWhenHidden,
    setAddedIds,
    finishCrossfadeRef,
    fadeFrameRef,
    seekHost,
    setPositionMs,
    endedTrackRef,
    naturalCrossfadeTrackRef,
    setLoadRequest,
    pendingRestore,
    audioElementRef,
  });

  /**
   * Play/pause, with one thing to check before it reaches an element.
   *
   * A video the reader closed has no element to reach — `closeVideo` takes
   * the stage down and its own teardown releases the decoder — so the press
   * would land on a hidden audio deck holding no file, and the bar's play
   * button would be dead on a track it is still showing. Asking a closed
   * video to play means show it again, so that is what happens; everything
   * else is the ordinary command, unchanged.
   */
  const toggle = useCallback(() => {
    if (reopenVideo()) {
      return;
    }
    toggleElement();
  }, [reopenVideo, toggleElement]);

  /**
   * Play these, and never mind what was put away.
   *
   * Pressing the same video again after Back produces the same track id, and
   * the picture is remembered as closed BY that id — so the command loaded
   * it, marked the row as playing and showed nothing, which is a worse
   * failure than the one closing was added to fix. Asking for a track is the
   * end of any decision to hide it.
   */
  const startTracks = useCallback(
    (trackIds: readonly string[], startTrackId: string) => {
      openVideo();
      playTracksCommand(trackIds, startTrackId);
    },
    [openVideo, playTracksCommand],
  );
  /** The way back from a Surprise me. See `useSurpriseReturn`. */
  const { canReturn, returnToList, keepList, forgetList } = useSurpriseReturn({
    queueRef,
    addedIdsRef,
    readPositionMs,
    renames: renamesRef.current,
    pendingRestore,
    setResume,
    setQueue,
    setAddedIds,
    openVideo,
  });
  /** What every press of Play asks for; a surprise alone keeps the list. */
  const playTracks = useCallback(
    (trackIds: readonly string[], startTrackId: string) => {
      forgetList();
      startTracks(trackIds, startTrackId);
    },
    [forgetList, startTracks],
  );

  /**
   * The Back button over a picture: silence it, then put it away.
   *
   * PAUSE AND NOT STOP, because stopping rewinds — and the stage writes down
   * where the reader got to as it unmounts, so a rewind first meant every
   * video was remembered at nought and came back to its own beginning.
   * Measured: closed at 3:25, stored as 0.
   *
   * Pausing before hiding, and that order matters too. Hiding first unmounts
   * the element, and the pause resolves the element it acts on at the moment
   * it runs — it would find the hidden audio deck instead, leaving the
   * video's own decoder to be torn down mid-play by the unmount.
   */
  const closeVideo = useCallback(() => {
    pausePlayback();
    hideVideoStage();
  }, [hideVideoStage, pausePlayback]);

  /**
   * Rearranging what is coming, none of which can make a sound. See
   * `useQueueControls` for why that is a boundary rather than a filing
   * decision.
   */
  const {
    jumpToQueuePosition,
    appendToQueue,
    insertIntoQueue,
    removeUpNextAt,
    moveUpNext,
    setShuffle,
    cycleRepeat,
    retargetQueue,
    topUpQueue,
  } = useQueueControls({
    setQueue,
    queueRef,
    addedIdsRef,
    continuedIdsRef,
    setAddedIds,
    playTracks,
  });
  /** Surprise me: a song from anywhere, and Up Next in its style. See `useSurprise`. */
  const { surprise, carryOn, lastSurprise } = useSurprise({
    queueRef,
    addedIdsRef,
    playedIdsRef,
    playTracks: startTracks,
    keepList,
    setQueue,
    setAddedIds,
  });
  const stopAtEnd = useCallback(() => {
    releasePlayback('library');
    setIsPlaying(false);
  }, []);
  /** And pressed by itself when the list has nothing left. See `useSurpriseAtEnd`. */
  carryOnRef.current = useSurpriseAtEnd({
    isContinuationOn,
    trackById,
    surprise: carryOn,
    stop: stopAtEnd,
  });
  /**
   * Next/Previous, the scrubber and the fader — the controls that move the
   * listener rather than the list. See `useTransportControls`.
   */
  const { skip, seek } = useTransportControls({
    activeElement,
    seekQuietly,
    finishCrossfadeRef,
    hostOwnsTransportRef,
    seekHost,
    publishedPositionMs,
    setPositionMs,
    setQueue,
    isGuess,
  });
  /**
   * Telling the rest of the app what this player is doing, in the shape
   * every source can answer with. See `usePublishedTransport`.
   */
  usePublishedTransport({
    track,
    isPlaying,
    retainWhenHidden,
    publishedPositionMs,
    publishedDurationMs,
    toggle,
    skip,
    isUnplayable,
    seek,
    surprise,
  });
  /**
   * And what only this player has, for the mini player: its cover and
   * format, shuffle and repeat, stop, and the queue. See `libraryDeck.ts`.
   */
  /**
   * Music files dragged onto the player's queue from the computer.
   *
   * Two steps, in this order and no other: the files join the library first
   * (main gives each one a provisional row and its id — see
   * `library-queue-files`), and only then does the queue take those ids. The
   * other way round the queue would hold ids nothing could resolve yet and
   * the rows would draw as their own identifiers.
   */
  const addFiles = useCallback(
    async (paths: string[], at?: number): Promise<TDroppedMusic> => {
      // Capture the gap before an asynchronous folder scan can move the queue.
      const snapshot = queueRef.current;
      const beforeIds =
        at === undefined
          ? undefined
          : (snapshot?.order
              .slice(at)
              .map((index) => snapshot.trackIds[index])
              .filter((id): id is string => id !== undefined) ?? []);
      const trackIds = await queueFiles(paths);
      if (trackIds.length === 0) {
        return 'empty';
      }
      const joined =
        beforeIds === undefined
          ? appendToQueue(trackIds)
          : insertIntoQueue(trackIds, beforeIds);
      return joined > 0 ? 'added' : 'already';
    },
    [appendToQueue, insertIntoQueue, queueFiles],
  );
  usePublishedLibraryDeck({
    queue,
    track,
    trackById,
    isShuffled: queue?.isShuffled ?? false,
    repeat: queue?.repeat ?? 'off',
    stop,
    setShuffle,
    cycleRepeat,
    jumpToQueuePosition,
    surprise,
    canReturn,
    returnToList,
    addFiles,
    moveUpNext,
    removeUpNextAt,
    isGuess,
  });
  // And its playlists and Favourites, for the amp's Playlists and its heart.
  usePublishedPlaylistDeck(playTracks, appendToQueue);
  // Publish the handoff lease before giving up audible ownership. Otherwise
  // the synchronous owner update can let another tab's paused bar flash for
  // one render between tracks. The next real play event/telemetry frame claims
  // ownership again; expiry leaves it released for cleanup.
  useEffect(() => {
    if (retainWhenHidden) {
      releasePlayback('library');
    }
  }, [retainWhenHidden]);

  /**
   * The session and the clock travel separately.
   *
   * Native playback publishes the playhead four times a second. Keeping those
   * two numbers in this value invalidated LibraryWorkspace, Up Next, the video
   * stage and the full-screen artwork on every tick even though none of them
   * read either number. The clock has one visual consumer; the session has the
   * rest, so their context boundaries now match their actual update rates.
   */
  useEffect(() => {
    if (track !== undefined) {
      lastShown.track = track;
    }
  }, [track]);
  // While the remembered queue is being read back, the song it held - and
  // only if the queue being read back is on that very song.
  const [rememberedId] = useState(() => {
    const memory = readPlaybackMemory();
    const index = memory?.order[memory.position];
    return index === undefined ? undefined : memory?.trackIds[index];
  });
  // Through the whole of it: the queue read back first, then its song
  // looked up - the song the queue is on, or before the queue is back, the
  // one it was on when the window last wrote it.
  const pendingId = queuedTrackId ?? (isQueueKnown ? undefined : rememberedId);
  // Only while the song is still being looked up: one the store has answered
  // as gone (a removed folder's) is no song to stand in for, or the bar went
  // on showing it with nothing left to play.
  const shownTrack =
    track ??
    (pendingId !== undefined &&
    !lookup.has(pendingId) &&
    lastShown.track?.id === pendingId
      ? lastShown.track
      : undefined);
  // Said only while the song it landed on is the one shown: the next change
  // of song takes it away.
  const unplayableNotice = useMemo(
    () =>
      unplayableNoticeState !== undefined &&
      unplayableNoticeState.landedOn === trackId
        ? {
            title: unplayableNoticeState.title,
            skipped: unplayableNoticeState.skipped,
          }
        : undefined,
    [trackId, unplayableNoticeState],
  );
  const value = useMemo<ILibraryPlayerSession>(
    () => ({
      queue,
      track: shownTrack,
      isPlaying,
      isShuffled: queue?.isShuffled ?? false,
      repeat: queue?.repeat ?? 'off',
      videoTrackId,
      isUnplayable,
      unplayableNotice,
      playTracks,
      stop,
      closeVideo,
      toggle,
      retargetQueue,
      topUpQueue,
      upNext,
      isDrawingMore,
      isUpNextSettling,
      isContinuationOn,
      setIsContinuationOn,
      jumpToQueuePosition,
      appendToQueue,
      removeUpNextAt,
      moveUpNext,
      surprise,
      canReturn,
      returnToList,
      lastSurprise,
      skip,
      seek,
      readPositionMs,
      setShuffle,
      cycleRepeat,
      registerVideoElement,
    }),
    [
      queue,
      shownTrack,
      isPlaying,
      videoTrackId,
      isUnplayable,
      unplayableNotice,
      playTracks,
      stop,
      closeVideo,
      toggle,
      retargetQueue,
      topUpQueue,
      upNext,
      isDrawingMore,
      isUpNextSettling,
      isContinuationOn,
      setIsContinuationOn,
      jumpToQueuePosition,
      appendToQueue,
      removeUpNextAt,
      moveUpNext,
      surprise,
      canReturn,
      returnToList,
      lastSurprise,
      skip,
      seek,
      readPositionMs,
      setShuffle,
      cycleRepeat,
      registerVideoElement,
    ],
  );
  const clock = useMemo<ILibraryPlayerClock>(
    () => ({
      positionMs: publishedPositionMs,
      durationMs: publishedDurationMs,
    }),
    [publishedDurationMs, publishedPositionMs],
  );

  return (
    <LibraryPlayerContext.Provider value={value}>
      <LibraryPlayerClockContext.Provider value={clock}>
        {children}
      </LibraryPlayerClockContext.Provider>
    </LibraryPlayerContext.Provider>
  );
};

export const useLibraryPlayerSession = (): ILibraryPlayerSession => {
  const context = useContext(LibraryPlayerContext);
  if (!context) {
    throw new Error(
      'useLibraryPlayerSession must be used inside LibraryPlayerProvider',
    );
  }
  return context;
};

/**
 * The session when a player stands above, nothing otherwise: for a panel
 * that offers more with a player (a record's Shuffle) and is still a whole
 * panel without one.
 */
export const useLibraryPlayerSessionIfAny = ():
  ILibraryPlayerSession | undefined =>
  useContext(LibraryPlayerContext) ?? undefined;

export const useLibraryPlayer = (): ILibraryPlayerContextValue => {
  const session = useLibraryPlayerSession();
  const clock = useContext(LibraryPlayerClockContext);
  if (!clock) {
    throw new Error(
      'useLibraryPlayer must be used inside LibraryPlayerProvider',
    );
  }
  return { ...session, ...clock };
};
