/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A recorded room as FluidEQ keeps it: what each ear got from every speaker.
 *
 * The files people have say it in half a dozen ways (`roomLayout.ts` reads
 * them); this is the one the app stores and the engine reads. The engine's
 * reader (`room_recording_file.cpp`) is pinned to it: a change here changes
 * both, in one commit, with the test on each side.
 *
 *   8 bytes   `FEQROOM1`
 *   u32 LE    the room's key: a checksum of everything after it
 *   u32 LE    sample rate
 *   u32 LE    samples in every path
 *   u32 LE    one bit a speaker, in the Room's order, the front pair always
 *   f32 LE    for each of those speakers its left ear, then its right
 */

/** The Room's own order, which every per-speaker list of it follows. */
export const ROOM_SPEAKER_NAMES = [
  'FL',
  'FR',
  'C',
  'SL',
  'SR',
  'RL',
  'RR',
] as const;
export type TRoomSpeaker = (typeof ROOM_SPEAKER_NAMES)[number];

/** Left ear, right ear. */
export type TEarPair = readonly [Float32Array, Float32Array];

export interface IRoomRecording {
  sampleRate: number;
  speakers: ReadonlyMap<TRoomSpeaker, TEarPair>;
}

const MAGIC = 'FEQROOM1';
const KEY_AT = 8;
const SUMMED_FROM = 12;
const HEADER_BYTES = 24;

/** Clear of the numbers the built-in rooms have in the slot it travels in. */
const FIRST_KEY = 0x10000;
const LAST_KEY = 0x7fffffff;

/**
 * FNV-1a over what follows the key, as the engine sums it. A room is named by
 * what it holds: the rack says this number, the file beside it states it, and
 * the same recording brought twice is the same room.
 */
const keyOf = (bytes: Uint8Array): number => {
  let hash = 2166136261;
  for (let at = SUMMED_FROM; at < bytes.length; at += 1) {
    // eslint-disable-next-line no-bitwise -- FNV-1a is defined on 32 bits
    hash = Math.imul(hash ^ bytes[at], 16777619);
  }
  // eslint-disable-next-line no-bitwise -- the same 32 bits, unsigned
  return FIRST_KEY + ((hash >>> 0) % (LAST_KEY - FIRST_KEY));
};

export const isRoomRecordingKey = (value: unknown): value is number =>
  Number.isInteger(value) &&
  Number(value) >= FIRST_KEY &&
  Number(value) < LAST_KEY;

/** The key its header states, or nothing for bytes that are no room. */
export const roomRecordingKey = (bytes: Uint8Array): number | undefined => {
  if (
    bytes.length <= HEADER_BYTES ||
    new TextDecoder().decode(bytes.subarray(0, KEY_AT)) !== MAGIC
  ) {
    return undefined;
  }
  const key = new DataView(bytes.buffer, bytes.byteOffset).getUint32(
    KEY_AT,
    true,
  );
  return isRoomRecordingKey(key) ? key : undefined;
};

/** The engine refuses longer (`FEQ_ROOM_RECORDING_MAX_SECONDS`). */
export const ROOM_RECORDING_MAX_SECONDS = 6;
export const ROOM_RECORDING_MIN_RATE = 8000;
export const ROOM_RECORDING_MAX_RATE = 384000;

export const encodeRoomRecording = (room: IRoomRecording): Uint8Array => {
  const present = ROOM_SPEAKER_NAMES.flatMap((speaker, index) => {
    const ears = room.speakers.get(speaker);
    return ears === undefined ? [] : [{ index, ears }];
  });
  const taps = present[0]?.ears[0].length ?? 0;
  if (
    !room.speakers.has('FL') ||
    !room.speakers.has('FR') ||
    present.some(({ ears }) => ears.some((ear) => ear.length !== taps))
  ) {
    throw new TypeError('A room needs its front pair, every path one length');
  }
  const bytes = new Uint8Array(HEADER_BYTES + present.length * 2 * taps * 4);
  const view = new DataView(bytes.buffer);
  bytes.set(new TextEncoder().encode(MAGIC));
  view.setUint32(12, room.sampleRate, true);
  view.setUint32(16, taps, true);
  view.setUint32(
    20,
    present.reduce((mask, { index }) => mask + 2 ** index, 0),
    true,
  );
  let at = HEADER_BYTES;
  present.forEach(({ ears }) =>
    ears.forEach((ear) =>
      ear.forEach((tap) => {
        view.setFloat32(at, tap, true);
        at += 4;
      }),
    ),
  );
  view.setUint32(KEY_AT, keyOf(bytes), true);
  return bytes;
};
