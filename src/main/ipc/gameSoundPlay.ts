/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import ChannelEnum from '../../common/channels';
import { ErrorCode } from '../../common/errors';
import { fetchPreset } from '../flush';
import putPresetInState from '../presetIntoState';
import { userMessageOf } from '../refusal';
import type { IGameSoundIpcDeps } from './gameSound';
import type { IReplySink } from './profiles';
import onWindowMessage from './windowMessages';

/**
 * The two things every game request does, shared by the game's own sound
 * (`gameSound.ts`) and by trying a profile from Community (`gamingShare.ts`):
 * putting a profile file on as the live sound, and running a request in the
 * profile picker's queue.
 */
const createGameSoundPlay = ({
  state,
  session,
  runProfileMutation,
  attachPresetToActiveDevice,
  hydrateActiveConvolution,
  notifyOutputStateChanged,
  handleUpdate,
  handleError,
}: IGameSoundIpcDeps) => {
  /** A profile file put on as the live sound and attached to the output. */
  const playProfile = async (
    event: IReplySink,
    channel: ChannelEnum,
    presetName: string,
    dir: string,
  ) => {
    putPresetInState(state, session, fetchPreset(presetName, dir));
    hydrateActiveConvolution();
    attachPresetToActiveDevice(presetName);
    await handleUpdate(event, channel, true);
    // The window holds its own copy of every layer and of the rack; it reads
    // them again exactly as it does when the output itself changes.
    notifyOutputStateChanged();
  };

  /**
   * Every handler that changes which profile an output plays runs in the
   * same queue as the profile picker's: a game coming to the front while
   * the listener loads a profile must not interleave with it and leave one
   * output's sound attached as another's.
   */
  const onGameMessage = (
    channel: ChannelEnum,
    work: (event: Electron.IpcMainEvent, args: unknown[]) => Promise<void>,
  ) => {
    onWindowMessage(channel, (event, arg) => {
      const args: unknown[] = Array.isArray(arg) ? arg : [];
      runProfileMutation(async () => {
        try {
          await work(event, args);
        } catch (error) {
          log.error(`Game sound: ${channel} failed`, error);
          handleError(event, channel, ErrorCode.FAILURE, userMessageOf(error));
        }
      }).catch(() => undefined);
    });
  };

  return { playProfile, onGameMessage };
};

export default createGameSoundPlay;
