/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A track running out, in the three forms that can happen.
 *
 * `handleEnded` is what to DO about it: repeat one restarts in place, anything
 * else advances, and reaching the last track with repeat off stops rather than
 * replaying what just finished.
 *
 * The host reporting `ended` is when it happens for real. It is a STATE and is
 * held until something else is loaded, so this fires on the edge and remembers
 * which track it fired for — read as an event it would advance the queue again
 * on every telemetry frame until the next load, forty times a second.
 *
 * The crossfade trigger is when it happens EARLY, on purpose: the overlap has
 * to start while there is still music to overlap with. It runs off the
 * published clock — the host's when a deck holds something, the element's
 * otherwise — because the element is paused once the host is playing and a
 * paused element emits no ticks.
 *
 * The programme end is the measured end of the MUSIC rather than of the file.
 * A track padded with five seconds of digital silence used to start its
 * two-second fade three seconds into that padding: inaudible at both ends.
 */
import {
  Dispatch,
  MutableRefObject,
  SetStateAction,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { IDspSettings } from '../../../common/dsp/chain';
import {
  ILibraryQueue,
  advanceQueue,
  currentTrackId,
  queueAtEnd,
} from '../../../common/library/queue';
import { ILibraryProgrammeEdges } from '../../../common/library/types';
import { releasePlayback } from '../../audio/playbackOwner';
import type { TSetPlaybackHandoff } from '../../audio/playbackHandoff';

const useTrackEnd = (options: {
  queueRef: MutableRefObject<ILibraryQueue | undefined>;
  setQueue: Dispatch<SetStateAction<ILibraryQueue | undefined>>;
  setIsPlaying: Dispatch<SetStateAction<boolean>>;
  setRetainWhenHidden: TSetPlaybackHandoff;
  trackIdRef: MutableRefObject<string | undefined>;
  audioElementRef: MutableRefObject<HTMLAudioElement | undefined>;
  /** Which track already triggered its own end, so it cannot do so twice. */
  endedTrackRef: MutableRefObject<string | undefined>;
  naturalCrossfadeTrackRef: MutableRefObject<string | undefined>;
  programmeEdgesRef: MutableRefObject<
    Map<HTMLMediaElement, ILibraryProgrammeEdges>
  >;
  /** True while a native deck holds the track, so the element is not audible. */
  hostOwnsTransportRef: MutableRefObject<boolean>;
  /** Move the audible deck's playhead. See `usePlayerEngine`. */
  seekHost: (positionMs: number) => void;
  /** True when the deck has reached the end of its file. */
  hostEnded: boolean;
  /**
   * The song the host's clock and `hostEnded` describe, or nothing while the
   * host is still on the song before (`hostClockTrackOf`).
   */
  hostClockTrackId: string | undefined;
  /** The song each element was last loaded with (`useDeckBookkeeping`). */
  elementTrackRef: MutableRefObject<Map<HTMLMediaElement, string>>;
  dspSettings: IDspSettings;
  publishedPositionMs: number;
  publishedDurationMs: number;
  /**
   * Asked when the last song ends with repeat off, before the player stops:
   * true when it is starting something else instead (Surprise me, see
   * `useSurpriseAtEnd`), and then it owns stopping if that comes to nothing.
   * A ref, read at the end: what it decides with changes far more often than
   * a song ends.
   */
  carryOnRef?: MutableRefObject<(endedTrackId: string) => boolean>;
}): ((element: HTMLMediaElement) => void) => {
  const {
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
  } = options;

  /**
   * The track that just finished. `repeat: 'one'` restarts it in place, on
   * the engine making the sound, rather than letting a `trackId` change
   * trigger a reload — and this early return is now the ONLY thing
   * implementing that mode. `advanceQueue` used to hold position for
   * repeat-one as well, which was redundant here and broke the skip buttons,
   * so it no longer does. Everything else calls `advanceQueue` and lets that
   * effect take over — stopping at the end with repeat off is `advanceQueue`
   * holding position at the last track combined with the check below, not a
   * separate rule here.
   */
  const handleEnded = useCallback(
    (element: HTMLMediaElement) => {
      const { current } = queueRef;
      if (!current) {
        return;
      }
      const restart = () => {
        setRetainWhenHidden(true);
        if (hostOwnsTransportRef.current) {
          /**
           * The deck, not the element. While a native deck holds the track
           * the element is paused and muted (`usePlayerEngine`), so
           * restarting IT restarted nothing anyone could hear: the deck sat
           * at its end and the song never came back (Ivan, 2026-09-22,
           * "the sound in the library is not repeating"). A seek on an ended
           * deck makes it ready again, and the transport was never stopped.
           *
           * And the same track will end again, and that end has to count:
           * the mark that keeps one end from advancing the queue forty times
           * a second is let go here, so the next real end is heard as one.
           */
          seekHost(0);
          endedTrackRef.current = undefined;
          return;
        }
        element.currentTime = 0;
        element.play().catch(() => undefined);
      };
      if (current.repeat === 'one') {
        restart();
        return;
      }
      const wasAtEnd = queueAtEnd(current);
      const endedTrackId = currentTrackId(current);
      // Nothing queued after it: asked first whether something else starts
      // in its place, the way a press on Surprise me would.
      const carriesOn =
        wasAtEnd &&
        current.repeat === 'off' &&
        endedTrackId !== undefined &&
        (carryOnRef?.current(endedTrackId) ?? false);
      const next = advanceQueue(current, 1);
      setRetainWhenHidden(!wasAtEnd || current.repeat === 'all' || carriesOn);
      setQueue(next);
      if (
        currentTrackId(next) === endedTrackId &&
        (!wasAtEnd || current.repeat === 'all')
      ) {
        // What comes next is the same song - a list of one on repeat, or a
        // list with it twice running. The loader is keyed on the song and
        // sees no change, so nothing would start it again but this.
        restart();
        return;
      }
      if (wasAtEnd && current.repeat === 'off' && !carriesOn) {
        // A player with nothing next just stops, rather than replaying the
        // track that just ended.
        releasePlayback('library');
        setIsPlaying(false);
      }
    },
    [
      carryOnRef,
      endedTrackRef,
      hostOwnsTransportRef,
      queueRef,
      seekHost,
      setIsPlaying,
      setQueue,
      setRetainWhenHidden,
    ],
  );

  /**
   * End of track, from the deck that actually reached it.
   *
   * The host reports `ended` as a STATE and holds it until something else is
   * loaded, so this fires on the edge and remembers which track it fired for.
   * Reading it as an event would advance the queue again on every telemetry
   * frame until the next load, which is forty times a second.
   *
   * The element's own `ended` is ignored while the host owns the transport —
   * see `onEnded`. One of them has to be the authority, and it is the one
   * making the sound.
   *
   * On the EDGE of the state and nothing else: this effect also re-runs
   * whenever `handleEnded` is rebuilt, and with repeat one letting go of the
   * per-track mark so the same song can end again, a re-run against a held
   * `ended` would restart the song a second time.
   *
   * And only an end of the song playing: until the host has it, `ended` is
   * the song before's (`hostClockTrackId`), and acting on it skipped the song
   * just asked for. So the edge is that of the two together. Taken off
   * `ended` alone, an end that came a moment before the host was known to
   * have the song used the edge up, and that song's end was never heard.
   *
   * The mark lasts as long as the end it stands for, and is let go with it:
   * kept past it, the song's next end counted as the one already seen.
   * Played to its end, the song after it begun, and gone back to with
   * Previous, a song ended in silence and the list stopped there (Ivan,
   * 2026-12-10: "sometimes the song ends and doesn't repeat or jump to the
   * next one").
   */
  const seenEndRef = useRef(false);
  useEffect(() => {
    const playing = trackIdRef.current;
    const atItsEnd =
      hostEnded && playing !== undefined && hostClockTrackId === playing;
    if (atItsEnd === seenEndRef.current) {
      return;
    }
    seenEndRef.current = atItsEnd;
    if (!atItsEnd) {
      endedTrackRef.current = undefined;
      return;
    }
    if (endedTrackRef.current === playing) {
      return;
    }
    endedTrackRef.current = playing;
    const element = audioElementRef.current;
    if (element) {
      handleEnded(element);
    }
  }, [
    hostEnded,
    hostClockTrackId,
    handleEnded,
    audioElementRef,
    endedTrackRef,
    trackIdRef,
  ]);

  /**
   * Start the overlap while there is still music to overlap with.
   *
   * Driven by the published clock rather than by the element's `timeupdate`,
   * which is where this lived. The element is no longer necessarily running —
   * once the host owns the transport it is paused, and a paused element emits
   * no ticks — so a check that hung off one would simply stop happening on the
   * engine that is actually playing.
   *
   * One path serves both engines: `publishedPositionMs` is the host's when
   * there is a deck and the element's otherwise, so this reads whichever one
   * is making the sound.
   *
   * THE CLOCK HAS TO BE THE PLAYING SONG'S. A press moves the queue at once
   * and the clock only once the song is loaded: the element's when the loader
   * tags it, before it can tick again (`elementTrackRef`), the host's when
   * the mirror has the song there (`hostClockTrackId`). In between it is the
   * song before's, and read as the new song's it said the new song was over.
   * "It's Gonna Be Me" (3:11) pressed while a longer song played at 4:10 was
   * handed over at once to the first song Keep playing had drawn under it —
   * an untagged "Track 6" from elsewhere in the library (Ivan, 2026-11-24).
   */
  useEffect(() => {
    const { current } = queueRef;
    const transition = dspSettings.crossfade;
    const playingId = current ? currentTrackId(current) : undefined;
    const element = audioElementRef.current;
    const clockTrackId = hostOwnsTransportRef.current
      ? hostClockTrackId
      : element && elementTrackRef.current.get(element);
    if (
      !current ||
      !playingId ||
      !element ||
      clockTrackId !== playingId ||
      !dspSettings.enabled ||
      !transition.enabled ||
      current.repeat === 'one' ||
      naturalCrossfadeTrackRef.current === playingId ||
      !Number.isFinite(publishedDurationMs) ||
      publishedDurationMs <= 0 ||
      (queueAtEnd(current) && current.repeat !== 'all') ||
      // A song does not cross into itself: it ends, and starts again.
      currentTrackId(advanceQueue(current, 1)) === playingId
    ) {
      return;
    }
    /**
     * The end of the music, not the end of the file.
     *
     * A track padded with five seconds of digital silence used to start its
     * two-second fade three seconds into that silence: nothing audible crossed
     * over, and the next song waited for the padding to run out. Without a
     * measurement this is the duration, which is what it always was.
     */
    const edges = programmeEdgesRef.current.get(element);
    const programmeEndMs = Math.min(
      publishedDurationMs,
      edges?.endMs ?? Number.POSITIVE_INFINITY,
    );
    // Not `remaining > 0`, which is the same test only while the programme
    // runs to the last sample. Once the end is trimmed, being already inside
    // the trailing silence — seeked into it, or arrived there while the DSP
    // was off — is a reason to hand over now.
    if (
      publishedPositionMs < publishedDurationMs &&
      programmeEndMs - publishedPositionMs <= transition.durationMs
    ) {
      naturalCrossfadeTrackRef.current = playingId;
      setQueue(advanceQueue(current, 1));
    }
  }, [
    publishedPositionMs,
    publishedDurationMs,
    hostClockTrackId,
    dspSettings,
    naturalCrossfadeTrackRef,
    audioElementRef,
    elementTrackRef,
    hostOwnsTransportRef,
    programmeEdgesRef,
    queueRef,
    setQueue,
  ]);

  return handleEnded;
};

export default useTrackEnd;
