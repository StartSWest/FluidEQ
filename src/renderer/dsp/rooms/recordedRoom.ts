/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DSP_DEFAULTS, IRoomSettings } from '../../../common/dsp/chain';
import { libraryRoomOf } from '../../../common/dsp/recordedRooms';
import {
  ROOM_SPEAKER_NAMES,
  TRoomSpeaker,
} from '../../../common/dsp/roomRecording';

/** What the picker calls a recorded room, beside the presets' own ids. */
const ENTRY_PREFIX = 'recorded:';
export const recordedEntryId = (key: number): string => `${ENTRY_PREFIX}${key}`;
export const recordedKeyOf = (entryId: string): number | undefined =>
  entryId.startsWith(ENTRY_PREFIX)
    ? Number(entryId.slice(ENTRY_PREFIX.length))
    : undefined;

/** Where a listener's own files are taken to stand: music's and films' ring. */
const RING: Readonly<Record<TRoomSpeaker, number>> = {
  FL: -30,
  FR: 30,
  C: 0,
  SL: -90,
  SR: 90,
  RL: -135,
  RR: 135,
};

export type TSpeakerAngles = readonly (readonly [TRoomSpeaker, number])[];

/** The speakers a room was recorded with, and where each stood. */
export const recordedAngles = (
  key: number,
  speakers: readonly TRoomSpeaker[] = ROOM_SPEAKER_NAMES,
): TSpeakerAngles => {
  const listed = libraryRoomOf(key)?.speakers;
  return ROOM_SPEAKER_NAMES.flatMap((speaker) => {
    if (listed !== undefined) {
      const angle = listed[speaker];
      return angle === undefined ? [] : [[speaker, angle] as const];
    }
    return speakers.includes(speaker)
      ? [[speaker, RING[speaker]] as const]
      : [];
  });
};

/**
 * `current` in a recorded room, as it was recorded: every dial that shapes a
 * recording fully open, which gives it back sample for sample, the bass left
 * in the speakers it came from, and nobody turned down or muted. The listener's
 * own choices and the power switch stay.
 */
export const recordedRoomSettings = (
  current: IRoomSettings,
  key: number,
): IRoomSettings => {
  const stood = new Map(recordedAngles(key));
  return {
    ...DSP_DEFAULTS.room,
    enabled: true,
    head: current.head,
    presetId: 'custom',
    recording: key,
    rendererVersion: 2,
    earlyReflectionDb: 0,
    ambienceMix: 1,
    ambienceDecayS: 1.8,
    ambienceDampingHz: 12000,
    preservePosition: true,
    bassManagement: false,
    angles: ROOM_SPEAKER_NAMES.map((one) => stood.get(one) ?? RING[one]),
  };
};
