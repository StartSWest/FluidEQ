/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  CHANNEL_LINE_CHANNEL,
  type IChannelLevel,
} from '../../common/channelLevels';
import type { IShownChannels } from './channelReader';

/**
 * EACH CHANNEL'S LEVEL, STRAIGHT TO A DRAWING'S OWN THREAD. A theme's meter
 * goes on by its own ears while the page is held by a change of theme
 * (`listening/soundLine.ts`), and what it hears there is the capture, of two
 * channels: a 5.1 song's fell to left and right for that half second. The
 * channels are measured outside the window, so main tells them to it here
 * (`main/channelLine.ts`), with the page in between only to open the line.
 */
type TWhich = Pick<IShownChannels, 'source' | 'names'>;

export interface IChannelsJoined extends TWhich {
  /** For the drawing's worker, to be given over with its message. */
  port: MessagePort;
}

/** Opens the line for what the page shows; `endpoint` is the output's, if it is one. */
export const joinChannels = (
  { source, names }: TWhich,
  endpoint?: string,
): IChannelsJoined => {
  const { port1, port2 } = new MessageChannel();
  window.postMessage(
    { channel: CHANNEL_LINE_CHANNEL, endpoint: endpoint ?? null },
    '*',
    [port1],
  );
  return { port: port2, source, names };
};

export interface IChannelLine {
  /** Asked once a frame; none before main has said anything. */
  shown: () => IShownChannels | undefined;
  stop: () => void;
}

/** The drawing's end of it. */
export const hearChannels = ({
  port,
  source,
  names,
}: IChannelsJoined): IChannelLine => {
  let fresh: readonly IChannelLevel[] | undefined;
  let hasSaid = false;
  // eslint-disable-next-line no-param-reassign -- a port is listened to by its own handler
  port.onmessage = ({ data }: MessageEvent<readonly IChannelLevel[]>) => {
    fresh = data;
    hasSaid = true;
  };
  const shown: IShownChannels = {
    source,
    names,
    read: () => {
      const levels = fresh;
      fresh = undefined;
      return levels;
    },
    // Whether they are still what is heard is the page's to say.
    leave: () => undefined,
  };
  return {
    shown: () => {
      // The engine says what it has heard since it was last asked. A song's
      // come by themselves, as the player reads them.
      if (source === 'output') {
        port.postMessage(null);
      }
      return hasSaid ? shown : undefined;
    },
    stop: () => port.close(),
  };
};
