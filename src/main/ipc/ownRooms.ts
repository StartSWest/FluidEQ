/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { BrowserWindow, dialog, type OpenDialogOptions } from 'electron';
import ChannelEnum from '../../common/channels';
import {
  IOwnRoom,
  IRoomPreview,
  TRoomPickAnswer,
} from '../../common/dsp/roomImport';
import { isRoomRecordingKey } from '../../common/dsp/roomRecording';
import { ErrorCode } from '../../common/errors';
import type { TSuccess } from '../../renderer/utils/equalizerApi';
import mainText from '../mainText';
import { Refusal, userMessageOf } from '../refusal';
import { IOpenedRoom, openRoom } from '../rooms/openRoom';
import { keepOwnRoom, listOwnRooms, removeOwnRoom } from '../rooms/ownRooms';
import onWindowMessage from './windowMessages';

export interface IOwnRoomsIpcDeps {
  userDataDir: string;
  handleError: (
    event: Electron.IpcMainEvent,
    channel: ChannelEnum | string,
    errorCode: ErrorCode,
    message?: string,
  ) => void;
  logger: { error(message: string, ...details: unknown[]): void };
}

const previewOf = (token: number, room: IOpenedRoom): IRoomPreview => ({
  token,
  name: room.name,
  speakers: [...room.layout.sources],
  mirrored: room.layout.mirrored,
  leftOut: room.leftOut,
});

/**
 * A listener's own rooms: picked, understood, named and kept.
 *
 * The room just opened is held here until it is kept or another is opened, so
 * what is saved is what was shown, even if the files change in between.
 */
export const registerOwnRoomsIpc = ({
  userDataDir,
  handleError,
  logger,
}: IOwnRoomsIpcDeps) => {
  let tokens = 0;
  let held: { token: number; room: IOpenedRoom } | undefined;

  const answer = <TResult>(
    channel: ChannelEnum,
    work: (
      event: Electron.IpcMainEvent,
      args: readonly unknown[],
    ) => Promise<TResult>,
  ) =>
    onWindowMessage(channel, async (event, args) => {
      try {
        const reply: TSuccess<TResult> = {
          result: await work(event, Array.isArray(args) ? args : []),
        };
        event.reply(channel, reply);
      } catch (error) {
        logger.error(`Own rooms: ${channel} failed`, error);
        handleError(event, channel, ErrorCode.FAILURE, userMessageOf(error));
      }
    });

  answer(ChannelEnum.GET_OWN_ROOMS, () =>
    Promise.resolve(listOwnRooms(userDataDir)),
  );

  answer<TRoomPickAnswer>(ChannelEnum.PICK_OWN_ROOM, async (event, [kind]) => {
    const options: OpenDialogOptions =
      kind === 'folder'
        ? {
            title: mainText('files.title.openRoom'),
            properties: ['openDirectory'],
          }
        : {
            title: mainText('files.title.openRoom'),
            properties: ['openFile', 'multiSelections'],
            filters: [
              {
                name: mainText('files.type.room'),
                extensions: ['wav', 'txt'],
              },
            ],
          };
    const owner = BrowserWindow.fromWebContents(event.sender);
    const { canceled, filePaths } = await (owner
      ? dialog.showOpenDialog(owner, options)
      : dialog.showOpenDialog(options));
    if (canceled || filePaths.length === 0) {
      return { kind: 'cancelled' };
    }
    let room;
    try {
      room = await openRoom(filePaths);
    } catch (error) {
      if (error instanceof Refusal) {
        return { kind: 'unreadable', message: userMessageOf(error) ?? '' };
      }
      throw error;
    }
    if (typeof room === 'string') {
      return { kind: 'refused', reason: room };
    }
    tokens += 1;
    held = { token: tokens, room };
    return { kind: 'opened', preview: previewOf(tokens, room) };
  });

  answer<IOwnRoom>(
    ChannelEnum.KEEP_OWN_ROOM,
    async (_event, [token, name, ownEars]) => {
      if (
        held === undefined ||
        held.token !== token ||
        typeof name !== 'string' ||
        typeof ownEars !== 'boolean'
      ) {
        throw new TypeError('Asked to keep a room that is not the open one');
      }
      const kept = await keepOwnRoom(userDataDir, held.room.layout, {
        name,
        ownEars,
      });
      held = undefined;
      return kept;
    },
  );

  answer<IOwnRoom[]>(ChannelEnum.REMOVE_OWN_ROOM, async (_event, [key]) => {
    if (!isRoomRecordingKey(key)) {
      throw new TypeError('Asked to remove what is not a room');
    }
    await removeOwnRoom(userDataDir, key);
    return listOwnRooms(userDataDir);
  });
};
