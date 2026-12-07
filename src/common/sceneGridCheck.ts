/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  judgeGridHeights,
  type IGridHeightsVerdict,
  type IGridLevelReading,
} from './sceneGridHeights';
import type { ISceneWave } from './sceneWave';

/**
 * Whether a graph scene (`sceneGraph.ts`) draws each frequency over the
 * graph's line for it, judged from where it lights up for pure tones, and
 * each level at the dB scale's height for it (`sceneGridHeights.ts`).
 *
 * The window plays each tone to the scene alone, at every shape and span a
 * graph is drawn in and looking closer, and reads where the picture changed
 * against the same instant without it (`sceneGridReading.ts`). This is what
 * that reading is held to - the same judge for the Studio's AI
 * (`check_grid`) and for Publish - so a scene the AI was told passes is one
 * Publish lets through.
 */

/**
 * The tones, one at a time. Two to an octave's neighbourhood on each side of
 * the middle and three decades apart at the ends, so a shift, a stretch and
 * a bend each show; and two inside every closer look the check takes
 * (`studioGridCheck.ts`), so a closer look can say stretched too.
 */
export const GRID_CHECK_TONES: readonly number[] = [
  50, 100, 200, 500, 1000, 2000, 5000, 10000,
];

/** Octaves from 20 Hz to 20 kHz: the band's whole length. */
export const BAND_OCTAVES = Math.log2(1000);

/** Where `hz` stands along the band, 0 at 20 Hz to 1 at 20 kHz. */
export const spectrumU = (hz: number) => Math.log(hz / 20) / Math.log(1000);

/** The frequency at `u` along the band. */
const hzAt = (u: number) => 20 * 1000 ** u;

/** `[left, right, bottom, top]` of the band on the panel, as `uSpectrumRect`. */
export type TGridRect = readonly [number, number, number, number];

/** One place the check draws the scene: a shape, the span shown, how close. */
export interface IGridCase {
  /** The panel it is drawn on, as `STUDIO_AGENT_SHAPES` names it. */
  shape: string;
  /** The frequencies across the plot, low to high, as the graph shows them. */
  range: readonly [number, number];
  /** A closer look: the frequency it is about, and how many times closer. */
  closer?: { hz: number; times: number };
  /**
   * The wave's height and position, where the case sets its own: a lowered
   * or lifted wave, which moves the dB scale and the band with it. Absent,
   * the wave the check was asked about.
   */
  wave?: ISceneWave;
  spectrumRect: TGridRect;
}

/**
 * Where one tone lit the picture, across its width 0..1 from the left: the
 * middle of what changed, and how wide it was. Absent: nothing changed.
 */
export interface IGridToneReading {
  hz: number;
  lit?: { x: number; width: number };
}

export interface IGridCaseReading extends IGridCase {
  tones: IGridToneReading[];
  /**
   * How far up the band each level of `GRID_CHECK_LEVELS` reached
   * (`sceneGridHeights.ts`). Absent, the heights were not measured.
   */
  levels?: IGridLevelReading[];
}

/**
 * How far a tone may light from its line. A sixth of an octave is a third of
 * the space between two names on the grid, and less than any eye reads as
 * "not on the line"; past it the miss is a scene's, not a rounding's. A bar
 * is as wide as it is, so a tone lighting a whole bar may land half of it
 * from the bar's middle - the half of what lit is allowed too, up to half an
 * octave, which no bar a graph scene is made of reaches.
 */
const LEAST_TOLERANCE_OCTAVES = 1 / 6;
const MOST_TOLERANCE_OCTAVES = 1 / 2;

/**
 * A tone is judged only this far inside the plot's ends: nearer, what it
 * lights is cut by the panel's edge and its middle moves inwards with no
 * fault of the scene's.
 */
const EDGE_OCTAVES = 1 / 3;

export interface IGridToneVerdict {
  hz: number;
  /** Where the tone's line is, across the picture 0..1. */
  expectedX: number;
  /** The frequency the grid has where the tone lit; absent if nothing did. */
  litHz?: number;
  /** Octaves from the line, positive towards the treble. */
  errorOctaves?: number;
  toleranceOctaves: number;
  ok: boolean;
}

/**
 * What is wrong, when something is: nothing lit for any tone, the whole
 * layout moved, its spacing wrong (wider or narrower than the band), or
 * neither alone - some tones off, others not.
 */
export type TGridDiagnosis =
  'pass' | 'dark' | 'shifted' | 'stretched' | 'uneven';

export interface IGridCaseVerdict {
  case: IGridCase;
  tones: IGridToneVerdict[];
  ok: boolean;
  diagnosis: TGridDiagnosis;
  /** The layout's mean miss, in octaves, positive towards the treble. */
  shiftOctaves: number;
  /** How much wider than the band the scene spaces frequencies: 1 is right. */
  stretch: number;
  /**
   * Whether it draws the music at the dB scale's heights; absent where they
   * were not measured. A case passes only when both halves do.
   */
  heights?: IGridHeightsVerdict;
}

export interface IGridVerdict {
  ok: boolean;
  cases: IGridCaseVerdict[];
}

const toneVerdict = (
  rect: TGridRect,
  { hz, lit }: IGridToneReading,
): IGridToneVerdict => {
  const length = rect[1] - rect[0];
  const expectedX = rect[0] + length * spectrumU(hz);
  if (!lit || length <= 0) {
    return {
      hz,
      expectedX,
      toleranceOctaves: LEAST_TOLERANCE_OCTAVES,
      ok: false,
    };
  }
  const litU = (lit.x - rect[0]) / length;
  const errorOctaves = (litU - spectrumU(hz)) * BAND_OCTAVES;
  const toleranceOctaves = Math.min(
    MOST_TOLERANCE_OCTAVES,
    Math.max(
      LEAST_TOLERANCE_OCTAVES,
      ((lit.width / length) * BAND_OCTAVES) / 2,
    ),
  );
  return {
    hz,
    expectedX,
    litHz: hzAt(litU),
    errorOctaves,
    toleranceOctaves,
    ok: Math.abs(errorOctaves) <= toleranceOctaves,
  };
};

/**
 * The misses fitted as a line along the band: its height at the tones'
 * middle is the shift, and its slope how much wider or narrower the scene
 * spaces frequencies than the band does.
 */
const fitMisses = (tones: IGridToneVerdict[]) => {
  const lit = tones.flatMap(({ hz, errorOctaves }) =>
    errorOctaves === undefined ? [] : [{ u: spectrumU(hz), e: errorOctaves }],
  );
  if (lit.length === 0) {
    return { shift: 0, slope: 0 };
  }
  const meanU = lit.reduce((sum, { u }) => sum + u, 0) / lit.length;
  const shift = lit.reduce((sum, { e }) => sum + e, 0) / lit.length;
  const spread = lit.reduce((sum, { u }) => sum + (u - meanU) ** 2, 0);
  const slope =
    spread > 0
      ? lit.reduce((sum, { u, e }) => sum + (u - meanU) * (e - shift), 0) /
        spread
      : 0;
  return { shift, slope };
};

const diagnose = (
  tones: IGridToneVerdict[],
  shift: number,
  slope: number,
): TGridDiagnosis => {
  if (tones.every(({ ok }) => ok)) {
    return 'pass';
  }
  if (tones.every(({ errorOctaves }) => errorOctaves === undefined)) {
    return 'dark';
  }
  const us = tones.map(({ hz }) => spectrumU(hz));
  const across = Math.max(...us) - Math.min(...us);
  // The fitted line's ends, from the tones' middle: past the tolerance there,
  // the spacing is what is wrong.
  if (Math.abs(slope) * (across / 2) > LEAST_TOLERANCE_OCTAVES) {
    return 'stretched';
  }
  return Math.abs(shift) > LEAST_TOLERANCE_OCTAVES ? 'shifted' : 'uneven';
};

/**
 * The tones a case can judge: inside its plot, clear of its ends. Every case
 * the window asks for has two at least (`studioGridCheck.ts`).
 */
const judgedTones = ({ range, tones }: IGridCaseReading) => {
  const edge = 2 ** EDGE_OCTAVES;
  return tones.filter(
    ({ hz }) => hz >= range[0] * edge && hz <= range[1] / edge,
  );
};

export const judgeGridCase = (reading: IGridCaseReading): IGridCaseVerdict => {
  const tones = judgedTones(reading).map((tone) =>
    toneVerdict(reading.spectrumRect, tone),
  );
  const { shift, slope } = fitMisses(tones);
  const { shape, range, closer, wave, spectrumRect, levels } = reading;
  const diagnosis = diagnose(tones, shift, slope);
  const heights = levels ? judgeGridHeights(spectrumRect, levels) : undefined;
  return {
    case: {
      shape,
      range,
      spectrumRect,
      ...(closer ? { closer } : {}),
      ...(wave ? { wave } : {}),
    },
    tones,
    ok: diagnosis === 'pass' && (heights?.ok ?? true),
    diagnosis,
    shiftOctaves: shift,
    stretch: 1 + slope / BAND_OCTAVES,
    ...(heights ? { heights } : {}),
  };
};

export const judgeGrid = (
  readings: readonly IGridCaseReading[],
): IGridVerdict => {
  const cases = readings.map(judgeGridCase);
  return { ok: cases.length > 0 && cases.every(({ ok }) => ok), cases };
};
