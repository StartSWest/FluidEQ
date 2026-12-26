/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where recorded rooms are, and the one an output plays put beside its rack.
 *
 * A room is `<key>.fqroom`, in the app's own assets or among the listener's.
 * The Library host opens it from there by itself. The engine cannot: it runs
 * as LOCAL SERVICE, which may not read a user's folders, so main copies the
 * room into the engine's folder before writing the rack that names it.
 */

import fs from 'fs';
import path from 'path';
import { roomRecordingKey } from '../../common/dsp/roomRecording';
import { outputConfigFileName } from '../../common/outputConfigFiles';
import { scheduleWriteOperation } from '../asyncWriter';
import { replaceBytesOverReaders } from '../atomicWrite';
import { roomHeadsDir } from '../roomHead';

/** Under the user's data folder; the host is started in that folder. */
export const OWN_ROOMS_FOLDER = 'rooms';

/** The shipped rooms, beside the shipped heads. */
export const libraryRoomsDir = (): string =>
  path.join(path.dirname(roomHeadsDir()), 'recorded');

let userData: string | undefined;

/** Told once at launch; without it only the shipped rooms are found. */
export const setRoomsUserData = (userDataDir: string): void => {
  userData = userDataDir;
};
export const roomsUserData = (): string | undefined => userData;

export const roomRecordingName = (key: number): string => `${key}.fqroom`;

const readRoom = async (key: number): Promise<Buffer> => {
  const name = roomRecordingName(key);
  try {
    return await fs.promises.readFile(path.join(libraryRoomsDir(), name));
  } catch (error) {
    if (
      userData === undefined ||
      (error as NodeJS.ErrnoException).code !== 'ENOENT'
    ) {
      throw error;
    }
    return fs.promises.readFile(path.join(userData, OWN_ROOMS_FOLDER, name));
  }
};

/** The key the file already there states, read from its header alone. */
const keyInPlace = async (filePath: string): Promise<number | undefined> => {
  const file = await fs.promises.open(filePath, 'r').catch(() => undefined);
  if (file === undefined) {
    return undefined;
  }
  try {
    const { buffer, bytesRead } = await file.read(Buffer.alloc(64), 0, 64, 0);
    return roomRecordingKey(buffer.subarray(0, bytesRead));
  } finally {
    await file.close();
  }
};

/**
 * Ask for the room `key` names to be beside an output's rack; 0 asks for
 * nothing. The engine reloads on every write in that folder, so a room that
 * is already there is left alone.
 *
 * False when the room is gone, its file thrown away by hand: the rack is then
 * written with the Room off. Naming a room that never comes would leave the
 * engine waiting for it, and every later edit unheard.
 */
export const writeRoomRecording = async (
  configDirPath: string,
  key: number,
  endpoint: string,
): Promise<boolean> => {
  if (key === 0) {
    return true;
  }
  const filename = outputConfigFileName('roomRecording', endpoint);
  if (!filename) {
    throw new TypeError('A recorded room needs a valid output GUID');
  }
  const filePath = path.join(configDirPath, filename);
  const room = await readRoom(key).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  });
  if (room === undefined) {
    return false;
  }
  await scheduleWriteOperation(filePath, async () => {
    if ((await keyInPlace(filePath)) !== key) {
      await replaceBytesOverReaders(filePath, room, () => Promise.resolve());
    }
  });
  return true;
};
