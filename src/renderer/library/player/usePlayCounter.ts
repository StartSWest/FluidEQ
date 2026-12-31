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
 * The Library's Plays column, counted the way a listener would count it.
 *
 * What a play is stands in `common/library/hearing.ts`, which main follows too.
 *
 * Nothing here waits or polls; the count lands on the tick that crosses the
 * line, and is written through the store's own write path in main.
 */

import { useCallback, useEffect, useRef } from 'react';
import {
  stepHearing,
  type IHearing,
  type IHearingNow,
} from '../../../common/library/hearing';
import { readTakeOver, readTakeOverBegun } from '../../dsp/takeOver';

/**
 * A song this page took over as it played (`takeOver.ts`) has been heard up
 * to there, by a page that is gone and by nobody since: it is the same play.
 */
const hearingTakenOver = (): IHearing | undefined => {
  const taken = readTakeOverBegun();
  if (!taken?.heard) {
    return undefined;
  }
  const { heardMs, atMs, isCounted } = taken.heard;
  const nowMs = taken.deck.positionSeconds * 1_000;
  return {
    trackId: taken.trackId,
    lastMs: nowMs,
    heardMs: heardMs + Math.max(0, nowMs - atMs),
    isCounted,
  };
};

const usePlayCounter = ({
  trackId,
  positionMs,
  durationMs,
  isPlaying,
}: {
  trackId: string | undefined;
  positionMs: number;
  durationMs: number;
  isPlaying: boolean;
}): (() => IHearingNow | undefined) => {
  const hearingRef = useRef<IHearing | undefined>(undefined);
  const hasBegun = useRef(false);
  if (!hasBegun.current) {
    hasBegun.current = true;
    hearingRef.current = hearingTakenOver();
  }

  useEffect(() => {
    if (trackId === undefined) {
      // No song yet is not another song, while one is being taken over.
      if (readTakeOver() === undefined) {
        hearingRef.current = undefined;
      }
      return;
    }
    const { hearing, isPlay } = stepHearing(hearingRef.current, {
      trackId,
      positionMs,
      durationMs,
      isPlaying,
    });
    hearingRef.current = hearing;
    if (!isPlay) {
      return;
    }
    window.electron?.ipcRenderer
      ?.noteLibraryTrackPlayed?.(trackId)
      .catch((error: unknown) => {
        // eslint-disable-next-line no-console -- context-rich error before it is dropped; one play goes uncounted
        console.error('Could not count a play', trackId, error);
      });
  }, [trackId, positionMs, durationMs, isPlaying]);
  return useCallback(() => {
    const now = hearingRef.current;
    return (
      now && {
        heardMs: now.heardMs,
        atMs: now.lastMs,
        isCounted: now.isCounted,
      }
    );
  }, []);
};

export default usePlayCounter;
