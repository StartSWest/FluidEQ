/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { IState, TApoLayer } from '../../common/constants';
import { ErrorCode } from '../../common/errors';
import ChannelEnum from '../../common/channels';
import { sanitizeSmartEqSettings } from '../../common/smartEq';
import type { TReplySink } from '../updateReply';
import onWindowMessage from './windowMessages';

export interface ISmartEqStepIpcDeps {
  state: IState;
  /** The update path's `handleLiveUpdate`: heard now, saved once it lands. */
  handleLiveUpdate: (
    event: TReplySink,
    channel: ChannelEnum | string,
  ) => Promise<void>;
  handleError: (
    event: TReplySink,
    channel: ChannelEnum | string,
    errorCode: ErrorCode,
  ) => void;
  applyingLayer: (layer: TApoLayer) => void;
}

/**
 * One step of Smart correction on its way to a curve (`smartEqLive.ts`).
 *
 * The same layer `SET_SMART_EQ` stores, taken the same way, and played the
 * same way; what differs is only that nothing is saved for it. The step is
 * a half-decibel of a walk whose end `SET_SMART_EQ` writes whole — or puts
 * back what played before, if the measurement is cancelled — so a profile
 * and a state file rewritten for each one held a curve nobody keeps, up to
 * twice a second for as long as a song is measured.
 */
export const registerSmartEqStepIpc = ({
  state,
  handleLiveUpdate,
  handleError,
  applyingLayer,
}: ISmartEqStepIpcDeps) => {
  onWindowMessage(ChannelEnum.PLAY_SMART_EQ_STEP, async (event, arg) => {
    const channel = ChannelEnum.PLAY_SMART_EQ_STEP;
    const settings = arg?.[0];

    if (
      settings !== undefined &&
      settings !== null &&
      typeof settings !== 'object'
    ) {
      handleError(event, channel, ErrorCode.INVALID_PARAMETER);
      return;
    }

    // As SET_SMART_EQ does: a layer being played is a layer wanted heard.
    applyingLayer('smart');
    state.smartEq = sanitizeSmartEqSettings(settings);
    await handleLiveUpdate(event, channel);
  });
};
