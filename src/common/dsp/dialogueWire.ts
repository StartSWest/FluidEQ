/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DIALOGUE_LIMITS, IDialogueSettings } from './dialogueStage';

/**
 * Dialogue on the rack's line: DIAL, schema, field count, then the switch,
 * Isolate, Clarity, Guard and the voice model's switch
 * (`FEQ_CHAIN_DIALOGUE_*` in `chain.h`). After every band's Saturation,
 * before the preset's curve, and written only while the stage is on, so every
 * rack without it is the line it always was. An engine before 1.38 refuses
 * the line whole, so the app takes the trailer off for one
 * (`ENGINE_DIALOGUE_SINCE`).
 */
export const CHAIN_DIALOGUE_TAG = 1145651532; // ASCII DIAL
export const CHAIN_DIALOGUE_SCHEMA = 1;
export const CHAIN_DIALOGUE_FIELDS = 5;
export const CHAIN_DIALOGUE_TRAILER = 8;

export const dialogueTrailer = (dialogue: IDialogueSettings): number[] => [
  CHAIN_DIALOGUE_TAG,
  CHAIN_DIALOGUE_SCHEMA,
  CHAIN_DIALOGUE_FIELDS,
  dialogue.enabled ? 1 : 0,
  dialogue.isolate ? 1 : 0,
  dialogue.clarity,
  dialogue.guard,
  dialogue.ai ? 1 : 0,
];

const within = (value: number, range: { min: number; max: number }) =>
  value >= range.min && value <= range.max;

const isSwitch = (value: number) => value === 0 || value === 1;

/** Whether a well-formed Dialogue trailer stands at `at`, as the engine reads one. */
export const isDialogueTrailer = (
  values: readonly number[],
  at: number,
): boolean =>
  values[at] === CHAIN_DIALOGUE_TAG &&
  values.length >= at + CHAIN_DIALOGUE_TRAILER &&
  values[at + 1] === CHAIN_DIALOGUE_SCHEMA &&
  values[at + 2] === CHAIN_DIALOGUE_FIELDS &&
  isSwitch(values[at + 3]) &&
  isSwitch(values[at + 4]) &&
  within(values[at + 5], DIALOGUE_LIMITS.clarity) &&
  within(values[at + 6], DIALOGUE_LIMITS.guard) &&
  isSwitch(values[at + 7]);
