/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ: an equaliser played by ear on round knobs, as a console's is
 * (`knob_eq.h` in the engine, where the reasons are written out). Three
 * ranges, bass, mid and treble, each with how much, where and how focused;
 * and Texture, the analogue colour it adds, in five sound textures (Ivan,
 * 2026-12-11: "instead of being parametric it shall use circular knobs ...
 * like 3 knobs per bass, mid, and treble ranges"; "what I mean by texture
 * was in the sound").
 *
 * It draws no curve: "the whole purpose is to make user feel analogic".
 *
 * Every range here is the engine's own clamp and decoder bound, so a value
 * the app writes is one the engine reads as written.
 */

export const KNOB_EQ_RANGES = ['bass', 'mid', 'treble'] as const;
export type TKnobEqRange = (typeof KNOB_EQ_RANGES)[number];

/**
 * The sound textures, in the order of their lamps and of their number on
 * the wire: a valve's even harmonics, tape's soft ceiling, a transformer's
 * weight in the bass, a transistor's edge, and a sheen on the top alone.
 */
export const KNOB_EQ_VOICES = [
  'valve',
  'tape',
  'iron',
  'transistor',
  'silk',
] as const;
export type TKnobEqVoice = (typeof KNOB_EQ_VOICES)[number];

export interface IKnobEqBand {
  /** dB, either way of flat. */
  gainDb: number;
  /** Where it works, Hz, inside its range's own sweep. */
  frequencyHz: number;
  /**
   * 0 to 1, how much of the range it keeps to. At the two ends of the
   * spectrum 0 is a shelf, the whole of the bass or the treble, and 1 a
   * bell round the frequency; in the middle 0 is a wide bell and 1 a narrow
   * one.
   */
  focus: number;
}

export interface IKnobEqSettings {
  enabled: boolean;
  /** The profile it came from, or empty once edited. */
  presetId: string;
  /**
   * Hear only what the stage changes: what a boost and the texture add, what
   * a cut takes away. A way of listening, never part of a sound: no profile
   * carries it, and it is dropped wherever a sound is stored or shared.
   */
  isolate: boolean;
  bass: IKnobEqBand;
  mid: IKnobEqBand;
  treble: IKnobEqBand;
  /** 0 to 1: how much of the sound texture is added; 0 adds none. */
  texture: number;
  voice: TKnobEqVoice;
}

/** How far each range's frequency knob sweeps, Hz. */
export const KNOB_EQ_SWEEPS: Readonly<
  Record<TKnobEqRange, { min: number; max: number }>
> = {
  bass: { min: 30, max: 300 },
  mid: { min: 200, max: 6000 },
  treble: { min: 2000, max: 20000 },
};

export const KNOB_EQ_LIMITS = {
  gainDb: { min: -12, max: 12 },
  focus: { min: 0, max: 1 },
  texture: { min: 0, max: 1 },
} as const;

const FLAT: Readonly<Record<TKnobEqRange, IKnobEqBand>> = {
  bass: { gainDb: 0, frequencyHz: 80, focus: 0.2 },
  mid: { gainDb: 0, frequencyHz: 1000, focus: 0.5 },
  treble: { gainDb: 0, frequencyHz: 9000, focus: 0.2 },
};

/** Off, every range flat and no texture: the input exactly. */
export const KNOB_EQ_DEFAULTS: IKnobEqSettings = {
  enabled: false,
  presetId: '',
  isolate: false,
  bass: { ...FLAT.bass },
  mid: { ...FLAT.mid },
  treble: { ...FLAT.treble },
  texture: 0,
  voice: 'valve',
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

const clampBand = (value: unknown, range: TKnobEqRange): IKnobEqBand => {
  const stored = isRecord(value) ? value : {};
  return {
    gainDb: clampNumber(
      stored.gainDb,
      KNOB_EQ_LIMITS.gainDb,
      FLAT[range].gainDb,
    ),
    frequencyHz: clampNumber(
      stored.frequencyHz,
      KNOB_EQ_SWEEPS[range],
      FLAT[range].frequencyHz,
    ),
    focus: clampNumber(stored.focus, KNOB_EQ_LIMITS.focus, FLAT[range].focus),
  };
};

export const isKnobEqVoice = (value: unknown): value is TKnobEqVoice =>
  KNOB_EQ_VOICES.some((voice) => voice === value);

/**
 * Anything stored, held to the engine's ranges. A rack saved before the
 * stage existed reads as one with it off, flat and clean.
 */
export const clampKnobEqSettings = (value: unknown): IKnobEqSettings => {
  const stored = isRecord(value) ? value : {};
  return {
    enabled: stored.enabled === true,
    presetId: typeof stored.presetId === 'string' ? stored.presetId : '',
    isolate: stored.isolate === true,
    bass: clampBand(stored.bass, 'bass'),
    mid: clampBand(stored.mid, 'mid'),
    treble: clampBand(stored.treble, 'treble'),
    texture: clampNumber(
      stored.texture,
      KNOB_EQ_LIMITS.texture,
      KNOB_EQ_DEFAULTS.texture,
    ),
    voice: isKnobEqVoice(stored.voice) ? stored.voice : KNOB_EQ_DEFAULTS.voice,
  };
};
