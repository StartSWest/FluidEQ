/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  AutoEqFormat,
  type IFiltersMap,
  type IHeadphoneSettings,
} from 'common/constants';
import {
  getHeadphoneFilters,
  getHeadphoneGraphicEq,
  hasHeadphoneCorrection,
} from 'common/headphone';
import { readCurveText } from 'common/myCurves';
import { getCurvePoints } from '../graph/curvePreview';

/**
 * A correction's shape as a short list of decibels, 20 Hz to 20 kHz in even
 * octaves: what a theme's device draws of it (`DspHeadsetStage.tsx`). Without
 * its preamp, which moves the whole curve and says nothing of its shape.
 */

export const RESPONSE_POINTS = 97;
const LOW_HZ = 20;
const HIGH_HZ = 20_000;

/** Two decimals: it is told to the drawing whenever it changes, as a list. */
const rounded = (value: number): number => Math.round(value * 100) / 100;

const inEvenOctaves = (
  points: readonly { x: number; y: number }[],
): number[] => {
  let at = 0;
  return Array.from({ length: RESPONSE_POINTS }, (_, index) => {
    const hz = LOW_HZ * (HIGH_HZ / LOW_HZ) ** (index / (RESPONSE_POINTS - 1));
    while (at < points.length - 2 && points[at + 1].x < hz) {
      at += 1;
    }
    const from = points[at];
    const to = points[at + 1] ?? from;
    const span = Math.log(to.x / from.x);
    const share =
      span > 0 ? Math.max(0, Math.min(1, Math.log(hz / from.x) / span)) : 0;
    return rounded(from.y + (to.y - from.y) * share);
  });
};

/** The correction playing, at full strength whatever strength it has. */
export const responseOfHeadphone = (
  headphone: IHeadphoneSettings | undefined,
): number[] | undefined => {
  if (!headphone || !hasHeadphoneCorrection(headphone)) {
    return undefined;
  }
  const full = { ...headphone, intensity: 1 };
  const graphicEq = getHeadphoneGraphicEq(full);
  const filters: IFiltersMap = Object.fromEntries(
    getHeadphoneFilters(full).map((filter, index) => {
      const id = `headphone-${index}`;
      return [id, { ...filter, id }];
    }),
  );
  const points = getCurvePoints(
    0,
    graphicEq.length > 0 ? AutoEqFormat.GRAPHIC : AutoEqFormat.PARAMETRIC,
    graphicEq,
    filters,
  );
  return points.length > 0 ? inEvenOctaves(points) : undefined;
};

/** A curve of the library or of My curves, by the text it is kept as. */
export const responseOfText = (
  text: string | undefined,
): number[] | undefined => {
  const parsed = text ? readCurveText(text) : undefined;
  if (!parsed) {
    return undefined;
  }
  const points = getCurvePoints(
    0,
    parsed.eqFormat,
    parsed.graphicEq,
    parsed.filters,
  );
  return points.length > 0 ? inEvenOctaves(points) : undefined;
};
