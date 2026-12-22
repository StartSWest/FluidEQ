/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IStripCurve } from '../common/waveStrip';
import type { IStripPictures } from './waveStripPictures';
import {
  curveAt,
  type IStripState,
  type TStripLevel,
} from './waveStripReading';

/** What a strip's layers are drawn with (`waveformStrip.ts`): a context in the strip's units, and the readings it draws. */
export interface IStage {
  context: CanvasRenderingContext2D;
  pictures: IStripPictures;
  state: IStripState;
  level: TStripLevel;
  isLight: boolean;
  width: number;
  height: number;
  /** One device pixel, in units. */
  pixel: number;
  /** How far the song's bars have gone by, in units; 0 where the reading stands still. */
  gone: number;
}

export const lineOf = (stage: IStage, curve: IStripCurve) =>
  curveAt(curve, stage.level, stage.state, stage.width);

/** A length on whole device pixels, so an edge is an edge. */
export const snapTo = (stage: IStage, at: number) =>
  Math.round(at / stage.pixel) * stage.pixel;
