/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue: a film's voices kept over its explosions, its music and its
 * effects (`dialogue.h` in the engine, where the reasons are written out).
 * Ivan, 2026-12-20: "que el volumen alto de los efectos y explosiones nunca
 * tape la voz y los diálogos ... especialmente las de español"; and "this
 * needs to be special and the best ... we create our own filter for this".
 *
 * Two dials, each the engine's own range: Clarity, how far everything but
 * the voice steps back while a voice speaks, and Guard, how close to the
 * voice's own level the loud moments are held. And the voice model, which
 * finds the voice in the centre the way the Voice module's cleaner finds it
 * in a microphone, so the rest can step back much further without the voice
 * going with it. It costs processor time and a download, so it is the
 * listener's switch alone: off by default and off in every factory pick
 * (Ivan, 2026-10-17: what makes processing slower is the user's choice).
 */
export interface IDialogueSettings {
  enabled: boolean;
  /** The profile it came from, or empty once edited. */
  presetId: string;
  /**
   * Hear only the voice as the stage hears it. A way of listening, never part
   * of a sound: no profile carries it.
   */
  isolate: boolean;
  /** 0 to 1: how far the rest steps back while a voice speaks. */
  clarity: number;
  /** 0 to 1: how close to the voice the loud moments are held. */
  guard: number;
  /** Find the voice with the voice model (the Voice module's download). */
  ai: boolean;
}

export const DIALOGUE_LIMITS = {
  clarity: { min: 0, max: 1 },
  guard: { min: 0, max: 1 },
} as const;

/**
 * What the engine does at a dial of one (`dialogue.h`): the rest's step back
 * while a voice speaks, its own split's and the voice model's, and how far
 * over the voice the loud moments may stand at a Guard of zero. The page
 * prints the dials in these terms.
 */
export const DIALOGUE_ROOM_MAX_DB = 6;
export const DIALOGUE_AI_ROOM_MAX_DB = 12;
export const DIALOGUE_HEADROOM_MAX_DB = 18;

/** How far the rest steps back at a Clarity, dB. */
export const dialogueRoomDb = (clarity: number, ai: boolean): number =>
  clarity * (ai ? DIALOGUE_AI_ROOM_MAX_DB : DIALOGUE_ROOM_MAX_DB);

/** How far over the voice the loud moments may stand at a Guard, dB. */
export const dialogueHeadroomDb = (guard: number): number =>
  DIALOGUE_HEADROOM_MAX_DB * (1 - guard);

/** Off, at the Movie profile's dials, without the model. */
export const DIALOGUE_DEFAULTS: IDialogueSettings = {
  enabled: false,
  presetId: 'movie',
  isolate: false,
  clarity: 0.6,
  guard: 0.8,
  ai: false,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const clampNumber = (
  value: unknown,
  range: { min: number; max: number },
  fallback: number,
): number =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.min(Math.max(value, range.min), range.max)
    : fallback;

/**
 * Anything stored, held to the engine's ranges. A rack saved before the
 * stage existed reads as one with it off.
 */
export const clampDialogueSettings = (value: unknown): IDialogueSettings => {
  const stored = isRecord(value) ? value : {};
  return {
    enabled: stored.enabled === true,
    presetId:
      typeof stored.presetId === 'string'
        ? stored.presetId
        : DIALOGUE_DEFAULTS.presetId,
    isolate: stored.isolate === true,
    clarity: clampNumber(
      stored.clarity,
      DIALOGUE_LIMITS.clarity,
      DIALOGUE_DEFAULTS.clarity,
    ),
    guard: clampNumber(
      stored.guard,
      DIALOGUE_LIMITS.guard,
      DIALOGUE_DEFAULTS.guard,
    ),
    ai: stored.ai === true,
  };
};
