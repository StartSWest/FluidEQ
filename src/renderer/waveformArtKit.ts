/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  artColourFor,
  type IArtStop,
  type TArtColour,
} from '../common/instrumentArt';
import type { IWaveRecipe } from '../common/instrumentPack';
import type { IWaveArt } from '../common/waveArt';
import type { IWornInstrument } from './store/wornInstruments';
import { clamp01, clampSigned, resample, soften } from './waveformFlatKit';

/** What the pack-drawn top wave's painters share (`waveformArt.ts`, `waveformArtBars.ts`). */

export interface IBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface IWaveArtInput {
  context: CanvasRenderingContext2D;
  worn: IWornInstrument<IWaveRecipe>;
  art: IWaveArt;
  isLight: boolean;
  box: IBox;
  /** The trace, signed, -1..1 at the pane's edge. */
  wave: readonly number[];
  /** The spectrum's bands, 0..1. */
  bands: readonly number[];
  /** A state's colour laid over the figure (clipping, paused), or none. */
  stateInk?: string;
}

export const ink = (input: IWaveArtInput, colour: TArtColour) =>
  artColourFor(colour, input.isLight);

/** The trace's envelope, `count` readings 0..1 across the pane: each the loudest it covers, softened. */
export const envelope = (wave: readonly number[], count: number) =>
  soften(
    resample(
      wave.map((value) => Math.abs(clampSigned(value))),
      count,
    ),
    1,
  );

export const addStops = (
  input: IWaveArtInput,
  gradient: CanvasGradient,
  stops: readonly IArtStop[],
  place: (at: number) => number = (at) => at,
) => {
  stops.forEach((stop) =>
    gradient.addColorStop(clamp01(place(stop.at)), ink(input, stop.colour)),
  );
};

export const middleOf = (box: IBox) => box.y + box.height / 2;
