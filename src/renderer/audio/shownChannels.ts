/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useMemo } from 'react';
import type { IChannelLevel } from 'common/channelLevels';
import { engineMeasuresChannels } from 'common/engineHealth';
import { reportError } from '../utils/logger';
import { useKnownAudioEngineStatus } from '../utils/useAudioEngineStatus';
import { useListenedOutput } from '../utils/useListenedOutput';
import { joinChannels, type IChannelsJoined } from './channelLine';
import type { IShownChannels } from './channelReader';
import {
  leaveSongChannels,
  readSongChannels,
  useSongChannelNames,
} from './songChannels';

/**
 * The channels a meter shows in place of left and right (Ivan, 2026-12-25:
 * "only show if we are playing 5.1 or 7.1 audio or if they are using speakers
 * that are like that", "don't show this for stereo").
 *
 * Two things have them, and each is measured where its channels are still
 * apart: a 5.1 or 7.1 song in the Library, by the player, and an output that
 * takes more than two, by the engine. A song's come first: they are its own,
 * whatever it is played through. Anything else is stereo and has none.
 */

const NEVER = () => undefined;

export interface IPageChannels extends IShownChannels {
  /** The same for a drawing's own thread, which hears them without the page. */
  join: () => IChannelsJoined;
}

const songChannels = (told: string): IPageChannels => {
  const which = { source: 'song', names: told.split(' ') } as const;
  let last = -1;
  return {
    ...which,
    join: () => joinChannels(which),
    read: () => {
      const { song, count } = readSongChannels();
      if (count === last) {
        return undefined;
      }
      last = count;
      return song.levels;
    },
    leave: leaveSongChannels,
  };
};

/**
 * Asked of the engine once a frame of whoever draws, one question on its way at
 * a time: it answers with what it has heard since the one before.
 */
const outputChannels = (
  guid: string,
  names: readonly string[],
): IPageChannels => {
  const which = { source: 'output', names } as const;
  let levels: readonly IChannelLevel[] | undefined;
  let isAsking = false;
  const ask = async () => {
    const read = window.electron?.ipcRenderer?.readEngineChannels;
    if (isAsking || !read) {
      return;
    }
    isAsking = true;
    try {
      levels = (await read(guid)) ?? levels;
    } catch (error) {
      reportError("reading the output's channels", error);
    } finally {
      isAsking = false;
    }
  };
  return {
    ...which,
    join: () => joinChannels(which, guid),
    read: () => {
      const latest = levels;
      levels = undefined;
      ask();
      return latest;
    },
    leave: NEVER,
  };
};

/** The engine measures for as long as it is asked, and is told of the end. */
const letOutputGo = () =>
  window.electron?.ipcRenderer
    ?.readEngineChannels?.(null)
    .catch((error: unknown) =>
      reportError("letting go of the output's channels", error),
    );

/** Names for an output known only by how many channels it takes. */
const NAMES_OF_COUNT: Readonly<Record<number, readonly string[]>> = {
  6: ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'],
  8: ['FL', 'C', 'FR', 'LFE', 'SL', 'SR', 'RL', 'RR'],
};

const useShownChannels = (): IPageChannels | undefined => {
  const told = useSongChannelNames();
  const status = useKnownAudioEngineStatus();
  const isMeasured =
    status?.engine === 'fluid' &&
    engineMeasuresChannels(status.fluid?.dllVersion);
  const { output } = useListenedOutput(isMeasured);
  const guid = output?.endpoint;
  const names = NAMES_OF_COUNT[output?.channels ?? 2];
  const shown = useMemo(() => {
    if (told) {
      return songChannels(told);
    }
    return guid && names ? outputChannels(guid, names) : undefined;
  }, [guid, names, told]);
  const isAsking = shown?.source === 'output';
  useEffect(() => {
    if (!isAsking) {
      return undefined;
    }
    // Back on screen, the first frame drawn asks again.
    const look = () => {
      if (document.hidden) {
        letOutputGo();
      }
    };
    document.addEventListener('visibilitychange', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      letOutputGo();
    };
  }, [guid, isAsking]);
  return shown;
};

export default useShownChannels;
