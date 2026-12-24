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
const listeners = new Set<() => void>();

export const setOwnRooms = (next: readonly IOwnRoom[]): void => {
  // Most listeners have none: hearing that again draws nothing again.
  if (next.length === 0 && rooms.length === 0) {
    return;
  }
  rooms = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  if (!isAsked) {
    isAsked = true;
    readOwnRooms().then(setOwnRooms, (error: unknown) => {
      // The built-in rooms and the library still play. Asked again next time.
      isAsked = false;
      // eslint-disable-next-line no-console -- the menu goes on without them, so this is the only trace of why
      console.error('Own rooms could not be read', error);
    });
  }
  return () => {
    listeners.delete(listener);
  };
};

export const useOwnRooms = (): readonly IOwnRoom[] =>
  useSyncExternalStore(subscribe, () => rooms);

/** What a recorded room is called, whoever brought it. */
export const recordedNameOf = (key: number): string =>
  libraryRoomOf(key)?.name ??
  rooms.find((room) => room.key === key)?.name ??
  String(key);
