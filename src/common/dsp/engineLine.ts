/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  engineAtLeast,
  engineRunsBandDrive,
  engineRunsDialogue,
  engineRunsDynamics,
  engineRunsFootsteps,
  engineRunsGame,
  engineRunsKnobEq,
  engineRunsVoice,
  engineRunsReverb,
  engineRunsVoiceLevel,
} from '../engineHealth';
import {
  asFootstepsAlone,
  withoutDynamics,
  withoutFootsteps,
  voiceWithoutLevel,
  withoutBandDrive,
  withoutDialogue,
  withoutKnobEq,
  withoutReverb,
  withoutRoomRecording,
  withoutVoice,
} from './chainWire';

/** The first engine that plays a recorded room (`room_recording_file.h`). */
export const ENGINE_RECORDED_ROOMS_SINCE: readonly [number, number] = [1, 41];

export const enginePlaysRecordedRooms = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_RECORDED_ROOMS_SINCE);

/**
 * What the installed FluidEQ Engine reads of the rack's newer trailers. An
 * engine refuses a line carrying one it does not know and bypasses the whole
 * rack, so each trailer is taken off, or cut down, for an engine older than
 * it: the rack then plays without that stage rather than not at all.
 */
export interface IEngineReads {
  /** The Game filter whole (1.26), Footsteps alone (1.25), or nothing. */
  game: 'game' | 'footsteps' | 'none';
  /** Dynamics (1.27). */
  dynamics: boolean;
  /** A microphone's Voice stage (1.31). */
  voice: boolean;
  /** Its Voice level, the trailer's schema 2 (1.33). */
  voiceLevel: boolean;
  /** A microphone's Reverb (1.33). */
  reverb: boolean;
  /** The knob EQ (1.35). */
  knobEq: boolean;
  /** Each band's own Saturation (1.37). */
  bandDrive: boolean;
  /** Dialogue (1.38). */
  dialogue: boolean;
  /** A recorded room (1.41). */
  recordedRooms: boolean;
}

/** An engine as new as the app: the line as written. */
export const ENGINE_READS_ALL: IEngineReads = {
  game: 'game',
  dynamics: true,
  voice: true,
  voiceLevel: true,
  reverb: true,
  knobEq: true,
  bandDrive: true,
  dialogue: true,
  recordedRooms: true,
};

/** Nothing known about the engine: the line every engine reads. */
export const ENGINE_READS_NONE: IEngineReads = {
  game: 'none',
  dynamics: false,
  voice: false,
  voiceLevel: false,
  reverb: false,
  knobEq: false,
  bandDrive: false,
  dialogue: false,
  recordedRooms: false,
};

export const engineReadsOf = (dllVersion: string | undefined): IEngineReads => {
  let game: IEngineReads['game'] = 'none';
  if (engineRunsGame(dllVersion)) {
    game = 'game';
  } else if (engineRunsFootsteps(dllVersion)) {
    game = 'footsteps';
  }
  return {
    game,
    dynamics: engineRunsDynamics(dllVersion),
    voice: engineRunsVoice(dllVersion),
    voiceLevel: engineRunsVoiceLevel(dllVersion),
    reverb: engineRunsReverb(dllVersion),
    knobEq: engineRunsKnobEq(dllVersion),
    bandDrive: engineRunsBandDrive(dllVersion),
    dialogue: engineRunsDialogue(dllVersion),
    recordedRooms: enginePlaysRecordedRooms(dllVersion),
  };
};

/** The line as the engine that `reads` describes can read it. */
export const lineForEngine = (
  values: number[],
  reads: IEngineReads,
): number[] => {
  // Dialogue first, then the bands' Saturation, the knob EQ, the Reverb and
  // Voice: each stands after the ones before it, and each strip finds its
  // own trailer from those.
  const placed = reads.recordedRooms ? values : withoutRoomRecording(values);
  const spoken = reads.dialogue ? placed : withoutDialogue(placed);
  const driven = reads.bandDrive ? spoken : withoutBandDrive(spoken);
  const knobbed = reads.knobEq ? driven : withoutKnobEq(driven);
  const reverbed = reads.reverb ? knobbed : withoutReverb(knobbed);
  let voiced = withoutVoice(reverbed);
  if (reads.voice) {
    voiced = reads.voiceLevel ? reverbed : voiceWithoutLevel(reverbed);
  }
  const line = reads.dynamics ? voiced : withoutDynamics(voiced);
  if (reads.game === 'game') {
    return line;
  }
  return reads.game === 'footsteps'
    ? asFootstepsAlone(line)
    : withoutFootsteps(line);
};
