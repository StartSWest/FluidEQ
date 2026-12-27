/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useSyncExternalStore } from 'react';
import {
  LIBRARY_PLAYS_ON_CHANNEL,
  wakeAtMs,
  type ILibraryPlaysOn,
} from '../../../common/libraryPlaysOn';
import type { IDspSettings } from '../../../common/dsp/chain';
import type { ILibraryTrack } from '../../../common/library/types';
import { nativeOwnsDspSource } from '../../dsp/sourceAnalysis';
import { useRackGate } from '../../dsp/rackPlacement';
import { leaveSongPlaying, useIsTakingOver } from '../../dsp/takeOver';
import type { IHearingNow } from './usePlayCounter';

/**
 * Whether the song that plays can go on without this page, and until where
 * (`common/libraryPlaysOn.ts`): said to main, which lets the page go in the
 * middle of it once the window is put away, and to `WindowHolds`, which holds
 * the page for the Library only when it cannot.
 *
 * ONLY A SONG THAT HAS NOTHING LEFT TO DECIDE. On the native host's deck, its
 * clock known to be this song's, past its first seconds and far from its end,
 * with the rack where it is when nobody has to move it: in the FluidEQ
 * Engine, which took the Library's source, or nowhere. A rack in the player's
 * own host is rebuilt by a page that starts, and heard doing it.
 */

let plan: ILibraryPlaysOn | undefined;
const listeners = new Set<() => void>();
const setPlan = (next: ILibraryPlaysOn | undefined) => {
  if (
    next?.path === plan?.path &&
    next?.wakeAtSeconds === plan?.wakeAtSeconds
  ) {
    return;
  }
  plan = next;
  // Main first: the hold that goes with it is let go of in a later message.
  window.electron?.ipcRenderer?.sendMessage?.(LIBRARY_PLAYS_ON_CHANNEL, [
    next ?? null,
  ]);
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The Library's song needs nothing of this page for now. */
export const useLibraryPlaysAlone = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => plan !== undefined,
    () => false,
  );

const useLibraryPlaysOn = ({
  track,
  isOnHost,
  isPlaying,
  hostClockTrackId,
  positionMs,
  durationMs,
  dspSettings,
  readHearing,
}: {
  track: ILibraryTrack | undefined;
  /** The native host holds the song, and has not reached its end. */
  isOnHost: boolean;
  isPlaying: boolean;
  /** The song the host's clock is known to describe. */
  hostClockTrackId: string | undefined;
  positionMs: number;
  durationMs: number;
  dspSettings: IDspSettings;
  readHearing: () => IHearingNow | undefined;
}): void => {
  const gate = useRackGate();
  const isTakingOver = useIsTakingOver();
  const isRackSettled =
    gate.librarySourceReady === true
      ? nativeOwnsDspSource()
      : !dspSettings.enabled;
  const isLeftAlone =
    track !== undefined &&
    track.kind === 'audio' &&
    isOnHost &&
    isPlaying &&
    !isTakingOver &&
    hostClockTrackId === track.id &&
    isRackSettled;
  const at = isLeftAlone
    ? wakeAtMs({
        positionMs,
        endMs: Math.min(
          durationMs > 0 ? durationMs : Number.NaN,
          track.normalization?.edges?.endMs ?? Number.POSITIVE_INFINITY,
        ),
        crossfadeMs: dspSettings.crossfade.enabled
          ? dspSettings.crossfade.durationMs
          : 0,
      })
    : undefined;
  const path = track?.path;
  useEffect(() => {
    setPlan(
      path === undefined || at === undefined
        ? undefined
        : { path, wakeAtSeconds: at / 1_000 },
    );
  }, [path, at]);
  useEffect(() => () => setPlan(undefined), []);

  // Written down as the page goes, and only then: read at that moment, it is
  // the song as it is left.
  const leavingRef = useRef<() => void>(() => undefined);
  leavingRef.current = () => {
    if (plan && track && plan.path === track.path) {
      leaveSongPlaying({
        trackId: track.id,
        path: track.path,
        isRackInEngine: gate.librarySourceReady === true,
        heard: readHearing(),
      });
    }
  };
  useEffect(() => {
    const leave = () => leavingRef.current();
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, []);
};

export default useLibraryPlaysOn;
