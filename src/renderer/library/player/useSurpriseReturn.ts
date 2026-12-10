/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Back to what was playing, after a Surprise me (Ivan, 2026-12-10: "when I am
 * listening to a nice song and I accidentally click Surprise me, those
 * previous songs are not available anymore").
 *
 * A surprise replaces the whole list, as every Play does, so the list it
 * replaces is kept here: the queue, which is ids, the picks in it, and where
 * the song stood. One list, in memory only, for the life of the window - the
 * player itself goes when another tab takes the sound, and a list kept in it
 * would go with it.
 *
 * It is the list from before the FIRST of a run of surprises: pressed again,
 * Surprise me changes the surprise, and what is missed is still what stood
 * before any of them. Playing anything by hand ends the run, and the list
 * with it: next has been answered by the listener.
 */
import {
  Dispatch,
  MutableRefObject,
  SetStateAction,
  useCallback,
  useEffect,
  useState,
} from 'react';
import {
  type ILibraryQueue,
  currentTrackId,
} from '../../../common/library/queue';
import { currentTrackIdOf } from '../../../common/library/trackRenames';
import type { IPendingRestore } from './pendingRestore';

interface IKeptList {
  queue: ILibraryQueue;
  /** The listener's own picks in it. */
  addedIds: ReadonlySet<string>;
  positionMs: number;
}

const kept: { list?: IKeptList } = {};

/** For tests: the window starts over. */
export const forgetKeptList = () => {
  kept.list = undefined;
};

/** A song to be picked up mid-way: which, and from where. */
export interface IResumePoint {
  trackId: string;
  positionMs: number;
}

/**
 * Where the song the queue has just been put back on picks up. Held while the
 * queue stands on that song and dropped when it moves on, so coming round to
 * it again starts it at its beginning.
 */
export const useResumePoint = (
  queuedTrackId: string | undefined,
): {
  resume: IResumePoint | undefined;
  setResume: (point: IResumePoint) => void;
} => {
  const [resume, setResume] = useState<IResumePoint | undefined>(undefined);
  useEffect(() => {
    setResume((point) =>
      point !== undefined && point.trackId !== queuedTrackId
        ? undefined
        : point,
    );
  }, [queuedTrackId]);
  return { resume, setResume };
};

/** The queue under the names its songs have now, after a tag write's moves. */
const renamedList = (
  list: IKeptList,
  renames: ReadonlyMap<string, string>,
): IKeptList => ({
  ...list,
  queue: {
    ...list.queue,
    trackIds: list.queue.trackIds.map((id) => currentTrackIdOf(renames, id)),
  },
  addedIds: new Set(
    [...list.addedIds].map((id) => currentTrackIdOf(renames, id)),
  ),
});

export interface ISurpriseReturn {
  /** Whether there is a list to go back to. */
  canReturn: boolean;
  /** Plays it, from the song and the second it was left at. */
  returnToList: () => void;
  /** A surprise is about to replace the list playing. */
  keepList: () => void;
  /** The listener played something else. */
  forgetList: () => void;
}

export const useSurpriseReturn = (options: {
  queueRef: MutableRefObject<ILibraryQueue | undefined>;
  addedIdsRef: MutableRefObject<ReadonlySet<string>>;
  /** The playhead of the song heard now. */
  readPositionMs: () => number;
  renames: ReadonlyMap<string, string>;
  /** The loader's own ask for a place in the next song it loads. */
  pendingRestore: MutableRefObject<IPendingRestore | undefined>;
  setResume: (point: IResumePoint) => void;
  setQueue: Dispatch<SetStateAction<ILibraryQueue | undefined>>;
  setAddedIds: Dispatch<SetStateAction<ReadonlySet<string>>>;
  /** A picture put away comes back for a film picked up again. */
  openVideo: () => void;
}): ISurpriseReturn => {
  const {
    queueRef,
    addedIdsRef,
    readPositionMs,
    renames,
    pendingRestore,
    setResume,
    setQueue,
    setAddedIds,
    openVideo,
  } = options;
  const [canReturn, setCanReturn] = useState(() => kept.list !== undefined);

  const forgetList = useCallback(() => {
    kept.list = undefined;
    setCanReturn(false);
  }, []);

  const keepList = useCallback(() => {
    const queue = queueRef.current;
    if (
      kept.list !== undefined ||
      queue === undefined ||
      currentTrackId(queue) === undefined
    ) {
      return;
    }
    kept.list = {
      queue,
      addedIds: addedIdsRef.current,
      positionMs: readPositionMs(),
    };
    setCanReturn(true);
  }, [addedIdsRef, queueRef, readPositionMs]);

  const returnToList = useCallback(() => {
    if (kept.list === undefined) {
      return;
    }
    const { queue, addedIds, positionMs } = renamedList(kept.list, renames);
    forgetList();
    const trackId = currentTrackId(queue);
    const playing = queueRef.current && currentTrackId(queueRef.current);
    if (trackId !== undefined && trackId !== playing) {
      // Asked of both that can play it: the loader, which puts the element
      // there once it can be moved, and the host, which cues its deck there.
      pendingRestore.current = { trackId, positionMs, startsPlaying: true };
      setResume({ trackId, positionMs });
    }
    openVideo();
    setAddedIds(addedIds);
    setQueue(queue);
  }, [
    forgetList,
    openVideo,
    pendingRestore,
    queueRef,
    renames,
    setAddedIds,
    setQueue,
    setResume,
  ]);

  return { canReturn, returnToList, keepList, forgetList };
};
