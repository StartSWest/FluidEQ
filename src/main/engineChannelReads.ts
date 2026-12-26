/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ipcMain, type WebContents } from 'electron';
import {
  ENGINE_CHANNELS_CHANNEL,
  type IChannelLevel,
} from '../common/channelLevels';

/** An engine's connection, as far as its channels go. */
export interface IChannelSource {
  endpoint?: string;
  /** Said by the handshake: an output of more than two channels, measured. */
  supportsChannels?: boolean;
  /** The engine is measuring them for us. */
  channelsWanted?: boolean;
  /** What each of those who ask has not been told yet. */
  channels: Map<object, IChannelLevel[]>;
}

/** What a reader is given of them; `endpoint` as it came from the window. */
export interface IOutputChannels {
  take: (asker: object, endpoint: string) => IChannelLevel[] | null | undefined;
  leave: (asker: object) => void;
}

const loudest = (levels: readonly IChannelLevel[]) =>
  Math.max(0, ...levels.map(({ peak }) => peak));

/**
 * Who is reading each output's channels: the window, and a drawing of its own
 * thread while the window is held (`channelLine.ts`). An answer is what the
 * engine has heard since the one before, so each is given to all of them: two
 * who took turns would each have seen half of the sound.
 */
export const createEngineChannelReads = <TSource extends IChannelSource>(
  sources: ReadonlySet<TSource>,
  engine: { ask: (source: TSource) => void; letGo: (source: TSource) => void },
) => {
  const askers = new Map<object, string>();
  /** An engine nobody asks any more measures nothing. */
  const settle = () => {
    const read = new Set(askers.values());
    sources.forEach((source) => {
      if (
        source.channelsWanted &&
        !(source.endpoint !== undefined && read.has(source.endpoint))
      ) {
        source.channelsWanted = false;
        source.channels.clear();
        engine.letGo(source);
      }
    });
  };
  const leave = (asker: object) => {
    askers.delete(asker);
    sources.forEach(({ channels }) => channels.delete(asker));
    settle();
  };
  return {
    leave,
    /**
     * The newest reading `asker` has not had: none where there is none, and
     * null for an output whose channels nobody measures.
     */
    take: (
      asker: object,
      endpoint: string,
    ): IChannelLevel[] | null | undefined => {
      if (askers.get(asker) !== endpoint) {
        askers.set(asker, endpoint);
        settle();
      }
      let result: IChannelLevel[] | undefined;
      let isMeasured = false;
      sources.forEach((source) => {
        if (source.endpoint !== endpoint || !source.supportsChannels) {
          return;
        }
        isMeasured = true;
        const levels = source.channels.get(asker);
        // As with a frame: of two effects on one output, the one with the sound.
        if (levels && (!result || loudest(levels) > loudest(result))) {
          result = levels;
        }
        source.channels.delete(asker);
        source.channelsWanted = true;
        engine.ask(source);
      });
      return isMeasured ? result : null;
    },
    /** The engine's answer. */
    heard: (source: TSource, levels: IChannelLevel[]) => {
      if (source.channelsWanted) {
        askers.forEach((endpoint, asker) => {
          if (endpoint === source.endpoint) {
            source.channels.set(asker, levels);
          }
        });
      }
    },
  };
};

/** The window's own reads, for as long as its page is there. */
export const answerChannelReads = (
  getWindow: () => { webContents: WebContents } | null,
  outputs: IOutputChannels,
): void => {
  let owner: WebContents | undefined;
  ipcMain.handle(ENGINE_CHANNELS_CHANNEL, (event, endpoint: unknown) => {
    const { sender } = event;
    if (sender !== getWindow()?.webContents) {
      return undefined;
    }
    if (owner !== sender) {
      owner = sender;
      const gone = () => outputs.leave(sender);
      sender.once('destroyed', gone);
      sender.on('render-process-gone', gone);
      sender.on('did-start-loading', gone);
    }
    if (typeof endpoint !== 'string') {
      outputs.leave(sender);
      return null;
    }
    return outputs.take(sender, endpoint);
  });
};
