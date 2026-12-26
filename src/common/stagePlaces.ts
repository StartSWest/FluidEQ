/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE DIALS OF EACH DSP STAGE'S PAGE, by group: the names a theme's device
 * calls them by when it says where each stands on its drawing
 * (`device/deviceDial.ts`; `low.freq` on the Exciter's). Said here, once,
 * and read by the app and by whoever draws a device.
 *
 * Every dial of a stage's page names its place from this list (`Dial`'s
 * `place`, checked by the type below), and `stagePlaces.test.tsx` draws every
 * page and compares, both ways: a dial added to a page and not to the list,
 * or left in the list and gone from its page, fails there.
 *
 * In the order of the page, which is the keyboard's. Not under `common/dsp`,
 * which holds what the engine is sent: nothing here changes a sound.
 */

const EXCITER_BAND = ['freq', 'range', 'drive', 'mix', 'texture'] as const;
const KNOB_EQ_RANGE = ['gain', 'freq', 'focus'] as const;

export const STAGE_PLACES = {
  normalizer: { mode: ['ceiling', 'target'] },
  denoise: {
    hiss: ['amount', 'limit', 'sensitivity', 'smoothing'],
    hum: ['harmonics', 'depth', 'width'],
    clicks: ['sensitivity', 'maxRepair'],
    voice: ['amount'],
  },
  deEsser: {
    find: ['sensitivity', 'low', 'high'],
    reduce: ['range', 'width'],
    timing: ['attack', 'release'],
    where: ['keep'],
  },
  dialogue: { voices: ['clarity'], guard: ['guard'] },
  exciter: {
    low: EXCITER_BAND,
    mid: EXCITER_BAND,
    high: EXCITER_BAND,
    align: ['amount'],
    organic: ['amount', 'focus', 'range'],
  },
  // The Equaliser and the Curve are bands on their own picture, picked from a
  // row under it; the dials of `band` turn the picked one.
  eq: {
    band: ['freq', 'gain', 'q'],
    dynamics: ['threshold', 'saturation'],
    whole: ['character', 'subsonic', 'saturation', 'monoBelow'],
  },
  curve: { curve: ['strength'], band: ['freq', 'gain', 'q'] },
  bassForge: {
    forge: ['split', 'sub', 'presence', 'texture', 'drive', 'mix'],
  },
  knobEq: {
    bass: KNOB_EQ_RANGE,
    mid: KNOB_EQ_RANGE,
    treble: KNOB_EQ_RANGE,
    texture: ['texture'],
  },
  bassPunch: {
    punch: ['split', 'attack', 'sustain', 'bloom', 'decay', 'duck', 'mix'],
  },
  dimension: {
    width: ['low', 'mid', 'high'],
    split: ['low', 'high', 'decorrelation'],
  },
  room: {
    character: ['size', 'walls', 'decay', 'damping'],
    bass: ['crossover', 'centre', 'sub'],
    stereo: ['music'],
    // The page's first look, before its own tuning is opened.
    quick: ['space', 'ambience', 'distance'],
    // The loudspeaker picked on the picture.
    speaker: ['distance', 'level'],
  },
  dynamics: { timing: ['attack', 'release', 'makeup', 'mix'] },
  maximizer: { level: ['drive', 'ceiling'], timing: ['lookAhead', 'release'] },
  master: { level: ['trim', 'ceiling', 'loudness', 'limiting', 'release'] },
  crossfade: { fade: ['duration'] },
  footsteps: {
    steps: ['lift', 'calm'],
    voices: ['voices'],
    environment: ['environment'],
  },
  // The microphone's own (the Mic page's other cards are the rack's).
  micLowCut: { below: ['cut', 'proximity'], pops: ['plosive'] },
  micGate: {
    level: ['threshold', 'range'],
    time: ['attack', 'hold', 'release'],
  },
  micCleaner: { voice: ['strength'] },
  micLevel: { level: ['target', 'maxLift'] },
  micReverb: {
    tail: ['mix', 'decay', 'predelay'],
    colour: ['tone', 'lowCut', 'width'],
    duck: ['depth'],
  },
} as const satisfies Record<string, Record<string, readonly string[]>>;

export type TPlacedStage = keyof typeof STAGE_PLACES;

type TPlacesOf<Stage extends string, Groups> = {
  [
    Group in keyof Groups & string
  ]: Groups[Group] extends readonly (infer Dial extends string)[]
    ? `${Stage}.${Group}.${Dial}`
    : never;
}[keyof Groups & string];

/** A dial's place, as its page names it: `exciter.low.freq`. */
export type TStagePlace = {
  [Stage in TPlacedStage]: TPlacesOf<Stage, (typeof STAGE_PLACES)[Stage]>;
}[TPlacedStage];
