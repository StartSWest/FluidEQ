/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { artColourFor } from '../common/instrumentArt';
import type { IWaveRecipe } from '../common/instrumentPack';
import type { IStripLine, IStripPlate, IWaveStrip } from '../common/waveStrip';
import type { IWornInstrument } from './store/wornInstruments';
import { stripPicture } from './waveStripPictures';
import { lineOf, snapTo, type IStage } from './waveStripKit';
import { stripLevel, type IStripState } from './waveStripReading';
import paintBand from './waveStripBand';
import paintBars from './waveStripBars';
import type { IBox } from './waveformArtKit';

/**
 * THE TOP WAVE IN A PACK'S MATERIALS (`waveStrip.ts`), one frame of
 * it: each layer over the last, in the strip's own units. Everything is a
 * copy from a picture already at the pane's size (`waveStripPictures.ts`), so
 * a frame is a few hundred small copies and nothing is filtered twice.
 */

export interface IWaveStripInput {
  context: CanvasRenderingContext2D;
  worn: IWornInstrument<IWaveRecipe>;
  strip: IWaveStrip;
  state: IStripState;
  isLight: boolean;
  ratio: number;
  box: IBox;
  /** A state's colour laid over the figure (clipping, paused), or none. */
  stateInk?: string;
}

const paintPlate = (stage: IStage, plate: IStripPlate) => {
  const { context } = stage;
  const picture = stripPicture(
    stage.pictures,
    plate.picture,
    plate.width,
    plate.height,
  );
  if (!picture) {
    return;
  }
  const perUnit = picture.width / plate.width;
  const room = stage.width - plate.inset * 2;
  // On whole device pixels: two parts that met inside one drew a seam.
  const lay = (from: number, taken: number, x: number, shown: number) => {
    const start = snapTo(stage, plate.inset + x);
    const end = snapTo(stage, plate.inset + x + shown);
    if (taken > 0 && end > start) {
      context.drawImage(
        picture,
        from * perUnit,
        0,
        taken * perUnit,
        picture.height,
        start,
        plate.y,
        end - start,
        plate.height,
      );
    }
  };
  const between = plate.width - plate.left - plate.right;
  const span = Math.max(0, room - plate.left - plate.right);
  // A whole number of repeats, so no piece is cut where the end begins.
  const count = plate.repeats ? Math.max(1, Math.round(span / between)) : 1;
  const each = span / count;
  for (let index = 0; index < count; index += 1) {
    lay(plate.left, between, plate.left + index * each, each);
  }
  lay(0, plate.left, 0, plate.left);
  lay(plate.width - plate.right, plate.right, room - plate.right, plate.right);
};

const paintLine = (stage: IStage, drawn: IStripLine) => {
  const { context, width } = stage;
  const line = lineOf(stage, drawn.on);
  const end = width - drawn.inset;
  const steps = Math.max(2, Math.ceil(end - drawn.inset));
  context.strokeStyle = artColourFor(drawn.colour, stage.isLight);
  context.lineWidth = drawn.width;
  context.lineJoin = 'round';
  context.lineCap = drawn.dash ? 'butt' : 'round';
  context.setLineDash(
    (drawn.dash ?? []).map((run) => Math.max(run, stage.pixel)),
  );
  context.beginPath();
  for (let index = 0; index <= steps; index += 1) {
    const x = drawn.inset + ((end - drawn.inset) * index) / steps;
    context.lineTo(x, line(x));
  }
  context.stroke();
  context.setLineDash([]);
};

const paintLayers = (stage: IStage, strip: IWaveStrip) => {
  const { context } = stage;
  const { reading } = strip;
  const { state, width } = stage;
  const levels = {
    now: stripLevel(state, reading, width, 'now'),
    peak: stripLevel(state, reading, width, 'peak'),
  };
  strip.layers.forEach((layer) => {
    stage.level = levels[layer.reads];
    context.globalCompositeOperation = layer.adds ? 'lighter' : 'source-over';
    context.globalAlpha = layer.alpha;
    switch (layer.kind) {
      case 'bars':
        paintBars(stage, layer);
        break;
      case 'band':
        paintBand(stage, layer);
        break;
      case 'line':
        paintLine(stage, layer);
        break;
      default:
        paintPlate(stage, layer);
    }
  });
  context.globalAlpha = 1;
  context.globalCompositeOperation = 'source-over';
};

/** The strip alone, for a state to colour: the bar behind it keeps its own. */
let stateLayer: HTMLCanvasElement | undefined;
/** How much of a state's colour lies over the materials, which still read under it. */
const STATE_SHARE = 0.6;

/** One frame of the strip. */
const paintWaveStrip = (input: IWaveStripInput) => {
  const { context, box, ratio, strip, stateInk } = input;
  const unit = box.height / strip.height;
  const scale = unit * ratio;
  const draw = (target: CanvasRenderingContext2D) => {
    target.save();
    target.beginPath();
    target.rect(box.x, box.y, box.width, box.height);
    target.clip();
    // On a whole device pixel: everything in the strip is snapped to it, and
    // two slices that met inside one drew a comb down the whole wave.
    target.translate(
      Math.round(box.x * ratio) / ratio,
      Math.round(box.y * ratio) / ratio,
    );
    target.scale(unit, unit);
    const width = box.width / unit;
    paintLayers(
      {
        context: target,
        pictures: { worn: input.worn, isLight: input.isLight, scale },
        state: input.state,
        level: () => 0,
        isLight: input.isLight,
        width,
        height: strip.height,
        pixel: 1 / scale,
        gone: strip.reading.from === 'song' ? input.state.passed * width : 0,
      },
      strip,
    );
    target.restore();
  };
  if (!stateInk) {
    draw(context);
    return;
  }
  stateLayer ??= document.createElement('canvas');
  const { canvas } = context;
  if (
    stateLayer.width !== canvas.width ||
    stateLayer.height !== canvas.height
  ) {
    stateLayer.width = canvas.width;
    stateLayer.height = canvas.height;
  }
  const layer = stateLayer.getContext('2d');
  if (!layer) {
    draw(context);
    return;
  }
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, stateLayer.width, stateLayer.height);
  layer.setTransform(context.getTransform());
  draw(layer);
  layer.globalCompositeOperation = 'source-atop';
  layer.globalAlpha = STATE_SHARE;
  layer.fillStyle = stateInk;
  layer.fillRect(box.x, box.y, box.width, box.height);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(stateLayer, 0, 0);
  context.restore();
};

export default paintWaveStrip;
