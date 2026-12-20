/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  dialogueHeadroomDb,
  dialogueRoomDb,
} from '../../common/dsp/dialogueStage';

/**
 * The scene Dialogue's page draws: a minute of a film, as the stage's own
 * rule plays it (`dialogue_decide.cpp`), from the two dials and the model's
 * switch. Not a measurement of what is playing: a picture of what the dials
 * do, the way a compressor's page draws its curve.
 *
 * Levels are dB against the voices (0). The rest of the film: a quiet room,
 * a score that swells, two blasts, a chase; the voices speak in four lines,
 * one of them under the first blast.
 */
export interface IDialogueSceneStep {
  /** The rest of the film as it was mixed, dB over the voices. */
  mixed: number;
  /** The same as the stage plays it. */
  heard: number;
  /** Whether a voice is speaking. */
  speaking: boolean;
}

export const DIALOGUE_SCENE_STEPS = 96;

/** The most the stage takes anything down (`FEQ_DIALOGUE_MAX_CUT_DB`). */
const MAX_CUT_DB = 15;

const bump = (at: number, centre: number, width: number, height: number) =>
  height * Math.exp(-(((at - centre) / width) ** 2));

/** The rest of the film at a step, dB against the voices. */
const restAt = (step: number): number => {
  const t = step / DIALOGUE_SCENE_STEPS;
  const room = -14 + 3 * Math.sin(t * 19);
  const score = bump(t, 0.36, 0.12, 15) + bump(t, 0.86, 0.1, 12);
  const blasts = bump(t, 0.47, 0.018, 30) + bump(t, 0.68, 0.022, 27);
  const chase = t > 0.72 && t < 0.8 ? 10 + 4 * Math.sin(t * 160) : 0;
  return Math.min(18, room + score + blasts + chase);
};

/** Where the four lines are: a quiet one, one under the first blast, two after. */
const LINES: readonly (readonly [number, number])[] = [
  [0.06, 0.24],
  [0.41, 0.52],
  [0.58, 0.66],
  [0.88, 0.97],
];

const speakingAt = (step: number): boolean => {
  const t = step / DIALOGUE_SCENE_STEPS;
  return LINES.some(([from, to]) => t >= from && t <= to);
};

export const dialogueScene = (
  clarity: number,
  guard: number,
  ai: boolean,
  enabled: boolean,
): IDialogueSceneStep[] => {
  const headroom = dialogueHeadroomDb(guard);
  const room = dialogueRoomDb(clarity, ai);
  return Array.from({ length: DIALOGUE_SCENE_STEPS + 1 }, (_, step) => {
    const mixed = restAt(step);
    const speaking = speakingAt(step);
    if (!enabled) {
      return { mixed, heard: mixed, speaking };
    }
    const held = Math.max(Math.min(0, headroom - mixed), -MAX_CUT_DB);
    const cut = Math.max(held - (speaking ? room : 0), -MAX_CUT_DB);
    return { mixed, heard: mixed + cut, speaking };
  });
};
