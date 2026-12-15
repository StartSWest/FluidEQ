/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' microphone for apps and calls, between the Mic tab and Windows
 * (`main/windowsMic.ts`). Answered `false` where Windows could not be asked:
 * the bridge's answers carry no null.
 */

import log from 'electron-log';
import ChannelEnum from '../../common/channels';
import { ErrorCode } from '../../common/errors';
import { MIC_GUID } from '../../common/micSound';
import type { IWindowsMic } from '../../common/windowsMic';
import type { TError, TSuccess } from '../../renderer/utils/equalizerApi';
import onWindowMessage from './windowMessages';

export interface IWindowsMicIpcDeps {
  read: () => Promise<IWindowsMic | undefined>;
  set: (guid: string) => Promise<IWindowsMic | undefined>;
}

export const registerWindowsMicIpc = ({ read, set }: IWindowsMicIpcDeps) => {
  const succeed = (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum,
    result: IWindowsMic | false,
  ) => {
    const reply: TSuccess<IWindowsMic | false> = { result };
    event.reply(channel, reply);
  };

  onWindowMessage(ChannelEnum.GET_WINDOWS_MIC, async (event) => {
    const channel = ChannelEnum.GET_WINDOWS_MIC;
    try {
      succeed(event, channel, (await read()) ?? false);
    } catch (error) {
      log.error('Could not read Windows’ microphone', error);
      succeed(event, channel, false);
    }
  });

  onWindowMessage(ChannelEnum.SET_WINDOWS_MIC, async (event, arg) => {
    const channel = ChannelEnum.SET_WINDOWS_MIC;
    const guid: unknown = Array.isArray(arg) ? arg[0] : undefined;
    if (typeof guid !== 'string' || !MIC_GUID.test(guid)) {
      const reply: TError = { errorCode: ErrorCode.INVALID_PARAMETER };
      event.reply(channel, reply);
      return;
    }
    try {
      succeed(event, channel, (await set(guid)) ?? false);
    } catch (error) {
      log.error(`Could not make ${guid} Windows’ microphone`, error);
      succeed(event, channel, false);
    }
  });
};
