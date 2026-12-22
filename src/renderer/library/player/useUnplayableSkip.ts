/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Moving past a song whose file will not open, and saying so on the bar.
 * The rule is `unplayableSkip.ts`; this is the player's state around it.
 *
 * The word stays for as long as the song it landed on is the one playing —
 * the next song after a skip, or the broken one itself when the list stopped
 * on it — and goes with the next change of song. No timer takes it away.
 */
import {
  Dispatch,
  MutableRefObject,
  SetStateAction,
  useCallback,
  useRef,
  useState,
} from 'react';
import { ILibraryQueue } from '../../../common/library/queue';
import { releasePlayback } from '../../audio/playbackOwner';
import type { TSetPlaybackHandoff } from '../../audio/playbackHandoff';
import { reportError } from '../../utils/logger';
import { decideUnplayableSkip } from './unplayableSkip';

export interface IUnplayableNotice {
  /** The song that would not open. */
  title: string;
  /** True when the list moved on past it; false when it stopped there. */
  skipped: boolean;
  /** The song the notice belongs to: shown while this one is playing. */
  landedOn: string;
}

export interface IUnplayableSkip {
  /** The element could not open `trackId`'s file. */
  skipUnplayable: (trackId: string, title: string) => void;
  /** A song's file opened: the run of songs passed over is over. */
  noteTrackOpened: () => void;
  notice: IUnplayableNotice | undefined;
}

export const useUnplayableSkip = (options: {
  queueRef: MutableRefObject<ILibraryQueue | undefined>;
  setQueue: Dispatch<SetStateAction<ILibraryQueue | undefined>>;
  setIsPlaying: Dispatch<SetStateAction<boolean>>;
  setIsUnplayable: (value: boolean) => void;
  setRetainWhenHidden: TSetPlaybackHandoff;
}): IUnplayableSkip => {
  const {
    queueRef,
    setQueue,
    setIsPlaying,
    setIsUnplayable,
    setRetainWhenHidden,
  } = options;
  const passedOverRef = useRef(new Set<string>());
  const [notice, setNotice] = useState<IUnplayableNotice | undefined>(
    undefined,
  );

  const decide = useCallback(
    (trackId: string, title: string, isFolderGone: boolean) => {
      const { current } = queueRef;
      if (!current) {
        return;
      }
      const decision = decideUnplayableSkip(
        current,
        trackId,
        passedOverRef.current,
        isFolderGone,
      );
      if (decision.kind === 'ignore') {
        return;
      }
      if (!isFolderGone) {
        passedOverRef.current.add(trackId);
      }
      if (decision.kind === 'next') {
        setRetainWhenHidden(true);
        setQueue(decision.queue);
        setNotice({ title, skipped: true, landedOn: decision.nextTrackId });
        return;
      }
      setNotice({ title, skipped: false, landedOn: trackId });
      setIsUnplayable(true);
      setRetainWhenHidden(false);
      releasePlayback('library');
      setIsPlaying(false);
    },
    [queueRef, setIsPlaying, setIsUnplayable, setQueue, setRetainWhenHidden],
  );

  // Main is asked first, since only it can look at the folder. A song chosen
  // while it does is why `decide` looks at the list again.
  const skipUnplayable = useCallback(
    (trackId: string, title: string) => {
      window.electron.ipcRenderer
        .isLibraryFolderGone(trackId)
        .catch(() => false)
        .then((isGone) => decide(trackId, title, isGone))
        .catch((error: unknown) =>
          reportError('A song that did not open was not passed over', error),
        );
    },
    [decide],
  );

  const noteTrackOpened = useCallback(() => {
    passedOverRef.current.clear();
  }, []);

  return { skipUnplayable, noteTrackOpened, notice };
};
