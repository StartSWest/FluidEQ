/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { ISoundProgress } from '../../common/soundChat/soundChat';
import type { TSoundWaiting } from './soundLive';

/**
 * How far a measurement has got, as the chat's progress line shows it, in a
 * store of its own.
 *
 * A listening at the output reports every painted frame (`soundLive.ts`),
 * about 160 times a second on Ivan's screen. It used to be a field of the
 * sound chat's store, whose every reader rendered again with each report -
 * the whole DSP page, the whole Library page, the pane and each of its
 * cards - for a bar that moves one percent at a time: in the harness, one
 * commit of the DSP page a frame (188 in 242 frames, none at rest) while the
 * bar changed 32 times. Seen as the window "moving very fast by
 * re-rendering" (Ivan, 2026-12-15). Now only the line reads it, and it
 * changes only when what the line shows does: the percent, the words, the
 * song named.
 */
export interface ISoundProgressShown {
  /** The share heard or measured, in whole percent. */
  percent: number;
  /** Listening at the output, not measuring a song. */
  live: boolean;
  /** Paused until the music comes back, and why. */
  waiting?: TSoundWaiting;
  /** The song being measured or waited for. */
  title?: string;
}

let shown: ISoundProgressShown | undefined;
const listeners = new Set<() => void>();

const same = (one: ISoundProgressShown, other: ISoundProgressShown) =>
  one.percent === other.percent &&
  one.live === other.live &&
  one.waiting === other.waiting &&
  one.title === other.title;

/** A measurement's progress, or none when it has ended. */
export const setSoundProgress = (
  progress:
    (ISoundProgress & { live?: boolean; waiting?: TSoundWaiting }) | undefined,
) => {
  const next: ISoundProgressShown | undefined =
    progress && progress.total > 0
      ? {
          percent: Math.round(
            Math.min(1, Math.max(0, progress.done / progress.total)) * 100,
          ),
          live: progress.live === true,
          ...(progress.waiting ? { waiting: progress.waiting } : {}),
          ...(progress.title ? { title: progress.title } : {}),
        }
      : undefined;
  if (next === shown || (next && shown && same(next, shown))) {
    return;
  }
  shown = next;
  listeners.forEach((listener) => listener());
};

export const readSoundProgress = (): ISoundProgressShown | undefined => shown;

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useSoundProgress = (): ISoundProgressShown | undefined =>
  useSyncExternalStore(subscribe, readSoundProgress, readSoundProgress);
