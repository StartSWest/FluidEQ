/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  crossfadeHandleBounds,
  type ICrossfadePoint,
  type ICrossfadeShape,
} from '../../common/dsp/crossfadeShape';
import type { TranslationKey } from '../../common/i18n/en';

/**
 * Moving one point of a crossfade's shape, for the plot's own handles
 * (`DspCrossfadeCurveEditor`) and for the same points on a theme's device
 * (`DspCrossfadeDevice`).
 */

export type TCrossfadeSide = 'outgoing' | 'incoming';

export const CROSSFADE_SIDES: readonly TCrossfadeSide[] = [
  'outgoing',
  'incoming',
];

export const CROSSFADE_HANDLE_LABELS: Record<TCrossfadeSide, TranslationKey> = {
  outgoing: 'dsp.crossfade.handleOutgoing',
  incoming: 'dsp.crossfade.handleIncoming',
};

/** The shape with one point elsewhere, kept between its neighbours. */
export const movedCrossfadeShape = (
  shape: ICrossfadeShape,
  side: TCrossfadeSide,
  index: number,
  at: number,
  gain: number,
): ICrossfadeShape => {
  const limits = crossfadeHandleBounds(shape[side], index);
  const next: ICrossfadePoint[] = shape[side].map((point, position) =>
    position === index
      ? {
          at: Math.min(limits.max, Math.max(limits.min, at)),
          gain: Math.min(1, Math.max(0, gain)),
        }
      : point,
  );
  return { ...shape, [side]: next };
};

/**
 * How far an arrow key moves a point, along and up, or nothing for another
 * key: a hundredth, and five of them with Shift.
 */
export const crossfadeNudge = (
  key: string,
  isLong: boolean,
): readonly [number, number] | undefined => {
  const step = isLong ? 0.05 : 0.01;
  const nudges: Partial<Record<string, readonly [number, number]>> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, step],
    ArrowDown: [0, -step],
  };
  return nudges[key];
};
