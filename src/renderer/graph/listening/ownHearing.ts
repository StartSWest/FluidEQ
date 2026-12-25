/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createEnergyState, readEnergy } from 'common/spectrumEnergy';
import type { ILiveFrame } from '../liveFrameReader';
import { createListenedFrames } from './listenedFrames';
import type { TToJoined } from './listeningMessages';

/**
 * A drawing's worker hearing the sound for itself (`soundLine.ts`): what it
 * did with the page's frames it does with these while the page is held.
 */

/**
 * How long a drawing listens before it goes by its own ears alone. What it
 * follows the sound with (a level's fall, a response's release) starts from
 * nothing, and by now stands where the page's own does.
 */
const WARM_MS = 600;
/** Before that the page is followed, unless it has said nothing for so long. */
const PAGE_LATE_MS = 40;

export interface IOwnHearing {
  /** The page has told a frame of its own. */
  pageTold: () => void;
  /** Whether what it hears itself is what it draws now. */
  isOwn: () => boolean;
  /** How long it has been listening. */
  heardMs: () => number;
  stop: () => void;
}

export const hearSound = (
  port: MessagePort,
  /** A moment of the sound; written over by the next. */
  onFrame: (frame: ILiveFrame, now: number) => void,
): IOwnHearing => {
  let show: ReturnType<typeof createListenedFrames> | undefined;
  let music = readEnergy(createEnergyState());
  let since: number | undefined;
  let pageAt = Number.NEGATIVE_INFINITY;
  const heardMs = () => (since === undefined ? 0 : performance.now() - since);
  // eslint-disable-next-line no-param-reassign -- a port is listened to by its own handler
  port.onmessage = ({ data }: MessageEvent<TToJoined>) => {
    if (data.kind === 'axes') {
      show = createListenedFrames({
        ...data,
        sound: {
          music: () => music,
          // Hop by hop is for the Studio's test signals, on the page alone.
          take: () => [],
        },
      });
      return;
    }
    const now = performance.now();
    since ??= now;
    music = data.frame.music ?? music;
    if (show) {
      onFrame(show(data.frame), now);
    }
  };
  return {
    pageTold: () => {
      pageAt = performance.now();
    },
    isOwn: () =>
      since !== undefined &&
      (heardMs() > WARM_MS || performance.now() - pageAt > PAGE_LATE_MS),
    heardMs,
    stop: () => port.close(),
  };
};
