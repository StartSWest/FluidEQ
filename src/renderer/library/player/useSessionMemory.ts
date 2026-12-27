/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Remembering what was playing, and putting it back.
 *
 * Two halves of one promise. On the way in, the stored queue is rebuilt from
 * whichever of its tracks the library still knows, and the playhead is offered
 * back as a PENDING restore rather than applied — the loader decides when the
 * ranges are known well enough for a seek to land, and cues the track without
 * playing it. Coming back to the app and having it start making noise on its
 * own is the wrong side of the line between "where you were" and "what you
 * asked for".
 *
 * On the way out, the position is written from a ref rather than from state,
 * because the save runs on `pagehide` — a render is not guaranteed to have
 * happened between the last tick and the window going away.
 */
import {
  Dispatch,
  MutableRefObject,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react';
import { ILibraryQueue } from '../../../common/library/queue';
import { useLibrary } from '../LibraryContext';
import {
  readPlaybackMemory,
  restorablePositionMs,
  writePlaybackMemory,
} from './playbackMemory';
import type { IPendingRestore } from './pendingRestore';
import { readTakeOver } from '../../dsp/takeOver';

export interface ISessionMemory {
  /**
   * Where the last session left off, offered to the loader rather than
   * applied here — see the ref's own comment.
   */
  pendingRestore: MutableRefObject<IPendingRestore | undefined>;
  /**
   * Whether the last session's queue has been read back - put in place, or
   * found not to be there. Until then an empty queue is not yet an answer,
   * and Up Next shows its rows on their way rather than "nothing queued".
   */
  isQueueKnown: boolean;
}

/**
 * Whether a queue is the listener's to keep, and so to write.
 *
 * THE CAUSE OF A PRESS COMING BACK AS THE SONG BEFORE IT: the gate that kept
 * the first render's empty queue from erasing the stored session held back
 * every queue until the read-back answered, so a song pressed in that window
 * lived only in memory, and a rebuild of the player before the answer
 * (leaving the tab before the song had started, a reload) read the old
 * session back over it — an untagged "Track 6" from the last session,
 * shuffled, in place of the song pressed (Ivan, 2026-11-24). Only the empty
 * queue is held back now: before the answer any queue at all is one the
 * listener made, since the read-back puts its own in place only after it
 * has stopped restoring, and declines once a queue exists.
 */
const isWorthWriting = (
  isRestoring: boolean,
  queue: ILibraryQueue | undefined,
): boolean => !isRestoring || queue !== undefined;

export const useSessionMemory = (options: {
  queue: ILibraryQueue | undefined;
  queueRef: MutableRefObject<ILibraryQueue | undefined>;
  positionMs: number;
  setQueue: Dispatch<SetStateAction<ILibraryQueue | undefined>>;
  setPositionMs: (value: number) => void;
}): ISessionMemory => {
  const { queue, queueRef, positionMs, setQueue, setPositionMs } = options;
  const { isIndexLoaded } = useLibrary();

  /**
   * Where the last session left off, waiting for the element to be ready for
   * it.
   *
   * Applied on `loadedmetadata`, never at load time — assigning a position
   * while the element is still at `HAVE_NOTHING` is exactly what emptied the
   * seekable range and broke seeking for the whole of that load; see the
   * loader's own comment. Cleared as soon as it is used, so it can only ever
   * move the playhead once.
   */
  const pendingRestore = useRef<IPendingRestore | undefined>(undefined);
  /** True until the stored session has been read back. No EMPTY queue is
   * written before that, or the first render's would erase the very thing
   * being restored (`isWorthWriting`). */
  const isRestoringRef = useRef(true);
  /** The same moment as state, for what draws from it (`isQueueKnown`). */
  const [isQueueKnown, setIsQueueKnown] = useState(false);

  /**
   * Puts the last session's queue and playhead back, once.
   *
   * Asks the library for the stored queue's songs, because a queue is a list
   * of ids and every one of them has to still exist — a rescan that dropped
   * the folder must leave the player empty rather than pointing at files that
   * are gone. Waits for the library's first answer, and writes no empty queue
   * until this one has come back (`isWorthWriting`), or the empty queue of
   * the first render would erase the very thing being restored. A queue the
   * listener made meanwhile wins: it is written at once, and the answer puts
   * nothing over it.
   */
  useEffect(() => {
    if (!isRestoringRef.current || !isIndexLoaded) {
      return undefined;
    }
    const memory = readPlaybackMemory();
    if (!memory) {
      isRestoringRef.current = false;
      setIsQueueKnown(true);
      return undefined;
    }
    let isCurrent = true;
    window.electron.ipcRenderer
      .queryLibrary({
        type: 'tracks',
        ids: Array.from(new Set(memory.trackIds)),
      })
      .then((found) => {
        if (!isCurrent) {
          return undefined;
        }
        isRestoringRef.current = false;
        setIsQueueKnown(true);
        // Something was pressed while the library answered: that is what the
        // listener wants now, not what they had last time.
        if (queueRef.current !== undefined) {
          return undefined;
        }
        const durationById = new Map(
          found.map((track) => [track.id, track.durationMs]),
        );
        /**
         * The queue as it was, minus whatever the library no longer has.
         *
         * One missing file used to drop the whole thing — a scan that lost a
         * folder, or a track renamed, and a two-hundred-song queue came back
         * empty, which the next write then made permanent (Ivan, 2026-09-21:
         * keep Up Next across a restart). What is left is still the queue the
         * listener had, in the order they had it, so it is rebuilt from the
         * survivors: the play order is filtered, the ids renumbered against
         * it — a queue may hold the same track twice, so they are numbered by
         * first appearance — and the playhead put back on the song it was
         * on, or the next one still there.
         */
        const playOrder = memory.order.map((index) => memory.trackIds[index]);
        const keptOrder = playOrder.filter((id) => durationById.has(id));
        if (keptOrder.length === 0) {
          return undefined;
        }
        const trackIds: string[] = [];
        keptOrder.forEach((id) => {
          if (!trackIds.includes(id)) {
            trackIds.push(id);
          }
        });
        const order = keptOrder.map((id) => trackIds.indexOf(id));
        // And the songs taken out of Up Next, still held though no longer
        // queued, as they were before the restart: the queue tops itself up
        // with what it has never held (`extendQueue`), so forgetting these
        // brought each one back the first time its list was asked for again.
        memory.trackIds.forEach((id) => {
          if (durationById.has(id) && !trackIds.includes(id)) {
            trackIds.push(id);
          }
        });
        const wantedId = playOrder[memory.position];
        const stillThere = durationById.has(wantedId)
          ? wantedId
          : playOrder.slice(memory.position).find((id) => durationById.has(id));
        const position = Math.max(
          0,
          stillThere === undefined ? 0 : keptOrder.indexOf(stillThere),
        );
        const restoreTrackId = keptOrder[position];
        // The song this page takes over as it plays (`dsp/takeOver.ts`) is
        // where the host has it, and goes on: nobody stopped it.
        const taken = readTakeOver();
        const isTaken = taken?.trackId === restoreTrackId;
        const restoreMs =
          taken && isTaken
            ? taken.deck.positionSeconds * 1_000
            : restorablePositionMs(
                memory.positionMs,
                durationById.get(restoreTrackId),
              );
        /**
         * Cued, never started — and that is unconditional.
         *
         * These are two separate questions and they were answered by one
         * `if`. `restorablePositionMs` decides whether the PLAYHEAD is worth
         * putting back, and it declines under five seconds; but the loader
         * reads this same ref to decide whether to cue the track or call
         * `play()` on it. So a session that ended two seconds into a song set
         * nothing here, fell through to the play branch, and the app started
         * making noise on its own at launch.
         *
         * Whether to resume a position is a judgement. Whether to start
         * playing unasked is not.
         */
        pendingRestore.current = {
          trackId: restoreTrackId,
          positionMs: restoreMs ?? 0,
          ...(taken && isTaken && taken.deck.isPlaying
            ? { startsPlaying: true }
            : {}),
        };
        if (restoreMs !== undefined) {
          setPositionMs(restoreMs);
        }
        // Over nothing but the empty queue: a press that landed after the
        // check above, in the same turn, is newer than anything stored.
        setQueue(
          (current) =>
            current ?? {
              trackIds,
              order,
              position,
              repeat: memory.repeat,
              isShuffled: memory.isShuffled,
              ...(memory.source === undefined ? {} : { source: memory.source }),
            },
        );
        return undefined;
      })
      .catch((error: unknown) => {
        // Nothing to put back is still an answer: stop holding writes.
        isRestoringRef.current = false;
        setIsQueueKnown(true);
        // eslint-disable-next-line no-console -- context-rich error before it is dropped; the player starts empty
        console.error('Could not read the last session back', error);
      });
    return () => {
      isCurrent = false;
    };
  }, [
    isIndexLoaded,
    queueRef,
    setQueue,
    setPositionMs,
    pendingRestore,
    isRestoringRef,
  ]);

  /**
   * Records what is playing and how far in.
   *
   * On the queue rather than on `positionMs`, which changes four times a
   * second — the position is read at that moment through a ref, and the
   * `pagehide` listener below catches the far more common case of the window
   * simply going away mid-track.
   */
  const positionRef = useRef(positionMs);
  positionRef.current = positionMs;
  useEffect(() => {
    if (!isWorthWriting(isRestoringRef.current, queue)) {
      return;
    }
    writePlaybackMemory(queue, positionRef.current);
  }, [queue, isRestoringRef]);

  useEffect(() => {
    const save = () => {
      if (isWorthWriting(isRestoringRef.current, queueRef.current)) {
        writePlaybackMemory(queueRef.current, positionRef.current);
      }
    };
    // `pagehide` rather than `beforeunload`: it fires on the reload a hot
    // rebuild triggers as well as on the window closing, and unlike
    // `unload` it is not skipped when the page goes into the back/forward
    // cache.
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
    // Refs, spelled out because the rule cannot see they are stable through a
    // hook boundary.
  }, [isRestoringRef, queueRef]);

  return { pendingRestore, isQueueKnown };
};
