/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Each microphone's sound, between the Mic tab and main (`ipc/micSound.ts`). */

import ChannelEnum from 'common/channels';
import type { IMicFacts } from 'common/micFacts';
import type {
  IMicSoundEntry,
  IMicSoundFile,
  TMicEffects,
  TMicSoundResult,
} from 'common/micSound';
import { clampWindowsMic, IWindowsMic } from 'common/windowsMic';
import { buildResponseHandler, sendRequest } from './ipcRequest';

export const getMicSound = (): Promise<IMicSoundFile> =>
  sendRequest<IMicSoundFile>(
    ChannelEnum.GET_MIC_SOUND,
    [],
    buildResponseHandler<IMicSoundFile>((result, resolve) => resolve(result)),
  );

/**
 * One mic's sound. `save` false while a control is moving: the rack is
 * written to the engine every step, the file only when the control is let go.
 */
export const setMicSound = (
  guid: string,
  entry: IMicSoundEntry,
  save: boolean,
): Promise<TMicSoundResult> =>
  sendRequest<TMicSoundResult>(
    ChannelEnum.SET_MIC_SOUND,
    [guid, entry, save],
    buildResponseHandler<TMicSoundResult>((result, resolve) => resolve(result)),
  );

/** Windows' "Audio enhancements" switch for one mic. */
export const getMicEffects = (guid: string): Promise<TMicEffects> =>
  sendRequest<TMicEffects>(
    ChannelEnum.GET_MIC_EFFECTS,
    [guid],
    buildResponseHandler<TMicEffects>((result, resolve) => resolve(result)),
  );

/** What Windows does with one mic; null where it could not be asked. */
export const getMicFacts = (guid: string): Promise<IMicFacts | null> =>
  sendRequest<IMicFacts | false>(
    ChannelEnum.GET_MIC_FACTS,
    [guid],
    buildResponseHandler<IMicFacts | false>((result, resolve) =>
      resolve(result),
    ),
  ).then((facts) => facts || null);

/** Windows' microphone for apps and calls; null where it could not be asked. */
export const getWindowsMic = (): Promise<IWindowsMic | null> =>
  sendRequest<IWindowsMic | false>(
    ChannelEnum.GET_WINDOWS_MIC,
    [],
    buildResponseHandler<IWindowsMic | false>((result, resolve) =>
      resolve(result),
    ),
  ).then((places) => (places ? clampWindowsMic(places) : null));

/**
 * Makes one mic Windows' microphone for apps and calls; answers the places
 * as Windows holds them after, or null where Windows refused.
 */
export const setWindowsMic = (guid: string): Promise<IWindowsMic | null> =>
  sendRequest<IWindowsMic | false>(
    ChannelEnum.SET_WINDOWS_MIC,
    [guid],
    buildResponseHandler<IWindowsMic | false>((result, resolve) =>
      resolve(result),
    ),
  ).then((places) => (places ? clampWindowsMic(places) : null));

export const selectMic = (guid: string): Promise<boolean> =>
  sendRequest<boolean>(
    ChannelEnum.SELECT_MIC,
    [guid],
    buildResponseHandler<boolean>((result, resolve) => resolve(result)),
  );
