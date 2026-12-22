/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWaveFigure, TWaveFigureName } from 'common/waveFigure';
import {
  createCapsules,
  createLamps,
  createPills,
  createPoints,
} from './waveFigureBars';
import {
  createCurve,
  createRidge,
  createScope,
  createThreads,
} from './waveFigureLines';
import {
  createDeck,
  createHeat,
  SONG_CSS_PX_PER_SECOND,
} from './waveFigureSong';
import type { TFigureDrawer } from './waveFigureKit';
import { createFigureReader, type IFigureInput } from './waveFigureReading';

/**
 * The title bar's wave as one of audio's own instruments (`waveFigure.ts`):
 * one frame of it, over the whole height of the pane.
 */

const DRAWERS: Record<TWaveFigureName, () => TFigureDrawer> = {
  ridge: createRidge,
  scope: createScope,
  lamps: createLamps,
  deck: createDeck,
  threads: createThreads,
  pills: createPills,
  points: createPoints,
  heat: createHeat,
  capsules: createCapsules,
  curve: createCurve,
};

/** The figures the song goes by in, which rest once it has left the pane. */
const PASSING: readonly TWaveFigureName[] = ['deck', 'heat'];
/**
 * Seconds of silence in which every other figure comes to rest: the slowest is
 * the snow lying on a full spectrum, down in 1.8 (`SETTLING`). They were drawn
 * as long as the song takes to cross the pane, some ten seconds, for nothing.
 */
const SETTLED_S = 2.5;

/** How much of a state's colour lies over the figure, still read under it. */
const STATE_SHARE = 0.6;
/** The level figure stands in the pane's top right corner: its half sizes. */
const READOUT = { fromRight: 32, y: 8, across: 46, down: 13 };

export interface IWaveFigureInput extends IFigureInput {
  context: CanvasRenderingContext2D;
  recipe: IWaveFigure;
  isLight: boolean;
  ratio: number;
  box: { x: number; y: number; width: number; height: number };
  /** A state's colour laid over the figure (clipping, paused), or none. */
  stateInk?: string;
}

export interface IWaveFigureView {
  /** One frame. Answers whether anything is still moving. */
  draw(input: IWaveFigureInput): boolean;
}

export const createWaveFigureView = (): IWaveFigureView => {
  const { reading, advance } = createFigureReader();
  let worn: { figure: TWaveFigureName; draw: TFigureDrawer } | undefined;

  return {
    draw: (input) => {
      const { context, recipe, isLight, ratio, box, stateInk, deltaMs } = input;
      if (worn?.figure !== recipe.figure) {
        worn = { figure: recipe.figure, draw: DRAWERS[recipe.figure]() };
      }
      advance(input);
      const { width, height } = box;
      context.save();
      context.beginPath();
      context.rect(box.x, box.y, width, height);
      context.clip();
      context.translate(box.x, box.y);
      worn.draw({
        context,
        reading,
        width,
        height,
        ratio,
        colours: isLight ? recipe.light : recipe.dark,
        touch: recipe.touch,
        isLight,
        seconds: Math.min(0.1, Math.max(0, deltaMs / 1000)),
      });
      context.globalAlpha = 1;
      if (stateInk) {
        context.globalCompositeOperation = 'source-atop';
        context.globalAlpha = STATE_SHARE;
        context.fillStyle = stateInk;
        context.fillRect(0, 0, width, height);
        context.globalAlpha = 1;
      }
      // The level figure stands in the drawing, as the preset's name does
      // (`WavePreset.scss`): the wave parts round it.
      context.globalCompositeOperation = 'destination-out';
      context.translate(width - READOUT.fromRight, READOUT.y);
      context.scale(READOUT.across, READOUT.down);
      const parting = context.createRadialGradient(0, 0, 0, 0, 0, 1);
      parting.addColorStop(0.62, '#000000');
      parting.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.fillStyle = parting;
      context.fillRect(-1, -1, 2, 2);
      context.restore();
      // At rest once the last of the music has gone by.
      const rest = PASSING.includes(recipe.figure)
        ? width / SONG_CSS_PX_PER_SECOND + 1
        : SETTLED_S;
      return deltaMs > 0 && reading.quiet < rest;
    },
  };
};
