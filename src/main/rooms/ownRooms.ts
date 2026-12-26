/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The rooms a listener brought, kept by the app.
 *
 * Copied in FluidEQ's own form, so that a room goes on playing when the folder
 * it came from is moved or thrown away. Each is a file named by what it holds,
 * with a line in `rooms.json`; the same recording brought twice is one room.
 */

import fs from 'fs';
import path from 'path';
import { IOwnRoom, OWN_ROOM_NAME_MAX } from '../../common/dsp/roomImport';
import {
  encodeRoomRecording,
  isRoomRecordingKey,
  ROOM_SPEAKER_NAMES,
  roomRecordingKey,
  TRoomSpeaker,
} from '../../common/dsp/roomRecording';
import writeFileAtomically from '../atomicWrite';
import { OWN_ROOMS_FOLDER, roomRecordingName } from './recordingFiles';
import type { IRoomLayout } from './roomLayout';

const roomsDir = (userDataDir: string) =>
  path.join(userDataDir, OWN_ROOMS_FOLDER);
const listPath = (userDataDir: string) =>
  path.join(roomsDir(userDataDir), 'rooms.json');

export const ownRoomPath = (userDataDir: string, key: number): string =>
  path.join(roomsDir(userDataDir), roomRecordingName(key));

const isSpeaker = (value: unknown): value is TRoomSpeaker =>
  ROOM_SPEAKER_NAMES.some((name) => name === value);

const isOwnRoom = (value: unknown): value is IOwnRoom => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const room = value as Partial<Record<keyof IOwnRoom, unknown>>;
  return (
    isRoomRecordingKey(room.key) &&
    typeof room.name === 'string' &&
    room.name.length > 0 &&
    room.name.length <= OWN_ROOM_NAME_MAX &&
    typeof room.ownEars === 'boolean' &&
    Array.isArray(room.speakers) &&
    room.speakers.every(isSpeaker)
  );
};

/** The rooms whose recording is still there. */
export const listOwnRooms = (userDataDir: string): IOwnRoom[] => {
  const file = listPath(userDataDir);
  if (!fs.existsSync(file)) {
    return [];
  }
  const kept: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Array.isArray(kept)
    ? kept
        .filter(isOwnRoom)
        .filter(({ key }) => fs.existsSync(ownRoomPath(userDataDir, key)))
    : [];
};

const writeList = (userDataDir: string, rooms: readonly IOwnRoom[]): void =>
  writeFileAtomically(
    listPath(userDataDir),
    `${JSON.stringify(rooms, undefined, 2)}\n`,
  );

export const keepOwnRoom = async (
  userDataDir: string,
  layout: IRoomLayout,
  { name, ownEars }: { name: string; ownEars: boolean },
): Promise<IOwnRoom> => {
  const bytes = encodeRoomRecording(layout);
  const key = roomRecordingKey(bytes);
  if (key === undefined) {
    throw new TypeError('A room was written that cannot be read back');
  }
  const room: IOwnRoom = {
    key,
    name: name.trim().slice(0, OWN_ROOM_NAME_MAX).trim() || String(key),
    speakers: ROOM_SPEAKER_NAMES.filter((one) => layout.speakers.has(one)),
    ownEars,
  };
  const others = listOwnRooms(userDataDir).filter((one) => one.key !== key);
  const dir = roomsDir(userDataDir);
  await fs.promises.mkdir(dir, { recursive: true });
  // Aside, then into place: a full disk leaves no half of a room behind a name.
  const target = ownRoomPath(userDataDir, key);
  const aside = `${target}.part`;
  await fs.promises.writeFile(aside, bytes);
  await fs.promises.rename(aside, target);
  writeList(userDataDir, [...others, room]);
  return room;
};

export const removeOwnRoom = async (
  userDataDir: string,
  key: number,
): Promise<void> => {
  writeList(
    userDataDir,
    listOwnRooms(userDataDir).filter((one) => one.key !== key),
  );
  await fs.promises.rm(ownRoomPath(userDataDir, key), { force: true });
};
