/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  getSmartEqPreview,
  subscribeSmartEqPreview,
  type TSmartEqPhase,
} from '../utils/smartEqPreview';
import { responseAt } from './smartEqDustDraw';

/**
 * What the settling dust (`SmartEqDust`) is drawn from. Smart correction
 * was its only measurement; Smart EQ and Tune with AI measure a record too
 * (Ivan, 2026-12-10: "show in the graph while doing smart eq and AI"), and
 * each says the same few things about its own: whether it is measuring,
 * how sure each stretch of the spectrum is, and the curve the points
 * gather onto.
 */

/** The curve in dB at each of `frequencies`, written into `into`. */
export type TDustCurve = (
  frequencies: Float64Array,
  into: Float64Array,
) => void;

export interface IDustRange {
  centreFrequency: number;
  /** 0..1: how near the range's points have gathered onto the curve. */
  confidence: number;
}

export interface IDustReading {
  phase: TSmartEqPhase;
  /** Low to high. */
  ranges: readonly IDustRange[];
  /** A new function for a new curve; none while there is nothing to draw. */
  curve?: TDustCurve;
  /** Counted up at every hold, so its arrival plays once each. */
  holdId: number;
  /** A line that left the graph, drawn once more and faded out. */
  departing?: TDustCurve;
  departId: number;
}

export interface IDustSource {
  read(): IDustReading;
  subscribe(listener: () => void): () => void;
  /**
   * A hold's arrival has played to its end on a graph: the points closed
   * into the line and the line handed over. Said from the frame that drew
   * the last of it, so whoever waits on it waits on what was seen.
   */
  arrived?(): void;
}

/** One curve function to a set of gains, so the same gains are one curve. */
const curves = new WeakMap<object, TDustCurve>();
const curveOf = (
  gains: Readonly<Record<string, number>> | undefined,
): TDustCurve | undefined => {
  if (!gains) {
    return undefined;
  }
  let curve = curves.get(gains);
  if (!curve) {
    curve = (frequencies, into) => {
      responseAt(gains, frequencies, into);
    };
    curves.set(gains, curve);
  }
  return curve;
};

/** Smart correction's own measurement (`smartEqPreview.ts`). */
export const correctionDust: IDustSource = {
  read: () => {
    const preview = getSmartEqPreview();
    return {
      phase: preview.phase,
      ranges: preview.regions,
      curve: curveOf(preview.gains),
      holdId: preview.holdId,
      departing: curveOf(preview.departing),
      departId: preview.departId,
    };
  },
  subscribe: subscribeSmartEqPreview,
};
