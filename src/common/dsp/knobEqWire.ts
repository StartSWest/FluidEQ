/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  IKnobEqSettings,
  KNOB_EQ_LIMITS,
  KNOB_EQ_RANGES,
  KNOB_EQ_SWEEPS,
  KNOB_EQ_VOICES,
} from './knobEqStage';

/**
 * The knob EQ on the rack's line: KNOB, schema, field count, then the
 * switch, Isolate, each range's gain, frequency and focus, the texture's
 * amount and the number of its voice (`FEQ_CHAIN_KNOB_EQ_*` in `chain.h`). After
 * every other stage's trailer, before the preset's curve, and
 * written only while the stage is on, so every rack without it is the line
 * it always was. An engine before 1.35 refuses the line whole, so the app
 * takes the trailer off for one (`ENGINE_KNOB_EQ_SINCE`).
 *
 * Schema 2. Schema 1, without Isolate, was engine 1.34's, which no release
 * carried; an engine built from that week reads as one without the stage.
 */
export const CHAIN_KNOB_EQ_TAG = 1263423298; // ASCII KNOB
export const CHAIN_KNOB_EQ_SCHEMA = 2;
export const CHAIN_KNOB_EQ_FIELDS = 13;
export const CHAIN_KNOB_EQ_TRAILER = 16;

/** A band's three values on the line. */
const BAND_FIELDS = 3;
/** Where the bands start: after the tag, schema, count, switch and Isolate. */
const BANDS_AT = 5;

export const knobEqTrailer = (knobEq: IKnobEqSettings): number[] => [
  CHAIN_KNOB_EQ_TAG,
  CHAIN_KNOB_EQ_SCHEMA,
  CHAIN_KNOB_EQ_FIELDS,
  knobEq.enabled ? 1 : 0,
  knobEq.isolate ? 1 : 0,
  ...KNOB_EQ_RANGES.flatMap((range) => [
    knobEq[range].gainDb,
    knobEq[range].frequencyHz,
    knobEq[range].focus,
  ]),
  knobEq.texture,
  KNOB_EQ_VOICES.indexOf(knobEq.voice),
];

const within = (value: number, range: { min: number; max: number }) =>
  value >= range.min && value <= range.max;

/** Whether a well-formed knob EQ trailer stands at `at`, as the engine reads one. */
export const isKnobEqTrailer = (
  values: readonly number[],
  at: number,
): boolean => {
  if (
    values[at] !== CHAIN_KNOB_EQ_TAG ||
    values.length < at + CHAIN_KNOB_EQ_TRAILER ||
    values[at + 1] !== CHAIN_KNOB_EQ_SCHEMA ||
    values[at + 2] !== CHAIN_KNOB_EQ_FIELDS ||
    (values[at + 3] !== 0 && values[at + 3] !== 1) ||
    (values[at + 4] !== 0 && values[at + 4] !== 1)
  ) {
    return false;
  }
  const bands = KNOB_EQ_RANGES.every((range, index) => {
    const read = at + BANDS_AT + index * BAND_FIELDS;
    return (
      within(values[read], KNOB_EQ_LIMITS.gainDb) &&
      within(values[read + 1], KNOB_EQ_SWEEPS[range]) &&
      within(values[read + 2], KNOB_EQ_LIMITS.focus)
    );
  });
  const tail = at + BANDS_AT + KNOB_EQ_RANGES.length * BAND_FIELDS;
  const voice = values[tail + 1];
  return (
    bands &&
    within(values[tail], KNOB_EQ_LIMITS.texture) &&
    Number.isInteger(voice) &&
    voice >= 0 &&
    voice < KNOB_EQ_VOICES.length
  );
};
