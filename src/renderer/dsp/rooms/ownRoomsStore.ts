/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IOwnRoom } from '../../../common/dsp/roomImport';
import { libraryRoomOf } from '../../../common/dsp/recordedRooms';
import { readOwnRooms } from '../../utils/equalizerApi';

/**
 * The rooms the listener brought, as main last said them. One list for the
 * picker and the dialog, asked for when the first of them is mounted.
 */
let rooms: readonly IOwnRoom[] = [];
let isAsked = false;
/** Whether main has said the list: until then nobody's room is known gone. */
let isRead = false;
const listeners = new Set<() => void>();

export const setOwnRooms = (next: readonly IOwnRoom[]): void => {
  // Most listeners have none: the same empty list draws nothing again.
  if (next.length > 0 || rooms.length > 0) {
    rooms = next;
  } else if (isRead) {
    return;
  }
  isRead = true;
  listeners.forEach((listener) => listener());
};

/** Asks main for the list, again too: a room's file can be thrown away by hand. */
export const readRoomsAgain = (): void => {
  isAsked = true;
  readOwnRooms().then(setOwnRooms, (error: unknown) => {
    // The built-in rooms and the library still play. Asked again next time.
    isAsked = false;
    // eslint-disable-next-line no-console -- the menu goes on without them, so this is the only trace of why
    console.error('Own rooms could not be read', error);
  });
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  if (!isAsked) {
    readRoomsAgain();
  }
  return () => {
    listeners.delete(listener);
  };
};

export const useOwnRooms = (): readonly IOwnRoom[] =>
  useSyncExternalStore(subscribe, () => rooms);

/**
 * Whether `key` names a room this computer does not have: its file was thrown
 * away by hand, or the rack came from somebody else's.
 */
export const useIsRoomGone = (key: number): boolean =>
  useSyncExternalStore(
    subscribe,
    () =>
      isRead &&
      key !== 0 &&
      libraryRoomOf(key) === undefined &&
      rooms.every((room) => room.key !== key),
  );

/** What a recorded room is called, whoever brought it. */
export const recordedNameOf = (key: number): string =>
  libraryRoomOf(key)?.name ??
  rooms.find((room) => room.key === key)?.name ??
  String(key);
