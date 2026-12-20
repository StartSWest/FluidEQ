/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>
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

import log from 'electron-log';
import ChannelEnum from '../common/channels';
import { ErrorCode } from '../common/errors';
import { TError } from '../renderer/utils/equalizerApi';

/**
 * Everything the update path uses an IPC event for, which is one method.
 *
 * Stated as its own type so the same path can be run with nobody waiting on
 * the answer — an engine switch reflushes, and there is no request in flight
 * to reply to. The alternative was a fake `IpcMainEvent`, which means a cast
 * through `unknown` over a hundred-property interface to reach a function
 * that only ever calls `reply`.
 */
export type TReplySink = {
  reply: (channel: string, ...args: unknown[]) => void;
};

export const handleError = (
  event: TReplySink,
  channel: ChannelEnum | string,
  errorCode: ErrorCode,
  // Only for failures the user can act on — a file at the wrong sample rate,
  // a name that is already taken. Internal faults keep the canned wording.
  detail?: string,
  // And what to do about it. Pass this whenever `detail` describes a rule
  // rather than a fault, or the canned "reach out to the developers" is left
  // underneath a message that needs no developer at all.
  action?: string,
) => {
  const reply: TError = {
    errorCode,
    ...(detail ? { detail } : {}),
    ...(action ? { action } : {}),
  };
  // The whole failure, not just where it came from. This logged the channel
  // name alone until 1.7.1, so any request that failed without logging for
  // itself left a bug report with one word about it: the user saw an error
  // on screen and the log said `audio-engine`.
  log.error(
    `Request failed on ${channel}: ${errorCode}`,
    ...(detail ? [detail] : []),
  );
  event.reply(channel, reply);
};

/**
 * Tell the update path's two reply shapes apart.
 *
 * `TSuccess` carries `result` and nothing else, so the presence of a numeric
 * `errorCode` is the whole distinction — the same test `ipcRequest.ts` makes
 * on the window's side of the same wire.
 */
export const isErrorReply = (payload: unknown): payload is TError =>
  typeof payload === 'object' &&
  payload !== null &&
  'errorCode' in payload &&
  typeof payload.errorCode === 'number';
