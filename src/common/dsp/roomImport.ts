/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What passes between the window and main while a listener brings a room.
 *
 * The recording itself never does. Main opens the files, holds the room, and
 * tells the window what it understood; the window answers with a name. A room
 * can be megabytes, and the window has no use for a sample of it.
 */

import type { TRoomSpeaker } from './roomRecording';

/** A room the listener brought, as the app keeps it. */
export interface IOwnRoom {
  /** Its recording's own (`roomRecording.ts`), and its file's name. */
  key: number;
  name: string;
  speakers: readonly TRoomSpeaker[];
  /** Recorded in the listener's own ears: their headphones are in it. */
  ownEars: boolean;
}

export const OWN_ROOM_NAME_MAX = 60;

/** Why a pick is no room, where the reason is about rooms (`openRoom.ts`). */
export const ROOM_REFUSALS = [
  'one-ear',
  'unknown-channels',
  'mixed-files',
  'no-front-pair',
  'no-room',
  'unsafe-path',
  'too-deep',
  'no-files',
  'too-many-files',
  'file-too-large',
  'missing-file',
] as const;
export type TRoomRefusal = (typeof ROOM_REFUSALS)[number];

export interface IRoomPreview {
  /** Which opened room this is: keeping another one is refused. */
  token: number;
  name: string;
  /** Each speaker found, and the file it came from. */
  speakers: readonly (readonly [TRoomSpeaker, string])[];
  /** Speakers made from their opposite, which the files did not have. */
  mirrored: readonly TRoomSpeaker[];
  /** An equaliser stood in the config and was left out of the room. */
  leftOut: boolean;
}

export type TRoomPickAnswer =
  | { kind: 'cancelled' }
  /** Main's own words, for a file that could not be read at all. */
  | { kind: 'unreadable'; message: string }
  | { kind: 'refused'; reason: TRoomRefusal }
  | { kind: 'opened'; preview: IRoomPreview };

export type TRoomPickKind = 'files' | 'folder';
