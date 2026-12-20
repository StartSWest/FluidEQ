/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IWaveBand,
  IWaveLayers,
  IWaveLine,
  IWaveRipples,
} from '../common/waveArt';
import { artImage } from './store/artImages';
import { clamp01, clampSigned, resample, soften } from './waveformFlatKit';
import paintBars from './waveformArtBars';
import { envelope, ink, middleOf, type IWaveArtInput } from './waveformArtKit';

export type { IWaveArtInput } from './waveformArtKit';

/**
 * THE TOP WAVE IN A PACK'S OWN DRAWING (`waveArt.ts`): its ground and axis,
 * then each figure, from the readings the wave already eases (the
 * spectrum's bands across the pane and the trace of the sound). Painted
 * straight onto the canvas at the pane's size, as the wave's own forms are
 * (`waveformFlatPaint.ts`). A paused or clipping wave is tinted over the
 * figure in the wave's own state colour, as its forms say those states.
 */

const paintGround = (input: IWaveArtInput) => {
  const { ground } = input.art;
  if (!ground) {
    return;
  }
  const { context, box } = input;
  context.fillStyle = ink(input, ground.fill);
  context.fillRect(box.x, box.y, box.width, box.height);
  if (ground.grid) {
    context.strokeStyle = ink(input, ground.grid);
    context.lineWidth = 0.5;
    context.beginPath();
    for (let column = 1; column < ground.columns; column += 1) {
      const x = box.x + (column / ground.columns) * box.width;
      context.moveTo(x, box.y);
      context.lineTo(x, box.y + box.height);
    }
    for (let row = 1; row < ground.rows; row += 1) {
      const y = box.y + (row / ground.rows) * box.height;
      context.moveTo(box.x, y);
      context.lineTo(box.x + box.width, y);
    }
    context.stroke();
  }
  if (ground.edge) {
    context.strokeStyle = ink(input, ground.edge);
    context.lineWidth = 1;
    context.strokeRect(box.x + 0.5, box.y + 0.5, box.width - 1, box.height - 1);
  }
};

const paintAxis = (input: IWaveArtInput) => {
  const { axis } = input.art;
  if (!axis) {
    return;
  }
  const { context, box } = input;
  const y = axis.at === 'top' ? box.y + axis.width / 2 : middleOf(box);
  context.strokeStyle = ink(input, axis.colour);
  context.lineWidth = axis.width;
  context.setLineDash(axis.dash ?? []);
  context.beginPath();
  context.moveTo(box.x, y);
  context.lineTo(box.x + box.width, y);
  context.stroke();
  context.setLineDash([]);
};

const paintLine = (input: IWaveArtInput, line: IWaveLine) => {
  const { context, box } = input;
  const middle = middleOf(box);
  const reach = box.height / 2 - line.width;
  const count = Math.max(24, Math.min(240, Math.round(box.width / 3)));
  const values =
    line.source === 'trace'
      ? resample(
          input.wave.map((value) => (clampSigned(value) + 1) / 2),
          count,
        ).map((value) => value * 2 - 1)
      : envelope(input.wave, count);
  const xAt = (index: number) =>
    box.x + (index / Math.max(1, values.length - 1)) * box.width;
  const swing = (index: number) =>
    line.swing > 0
      ? Math.sin((index / values.length) * Math.PI * 2 * line.swing)
      : 1;
  const edge = (side: 1 | -1) =>
    values.map((value, index): [number, number] => [
      xAt(index),
      middle - side * value * swing(index) * reach,
    ]);
  const upper = edge(1);
  const lower = line.mirrored ? edge(-1) : [];
  const trace = (points: [number, number][]) => {
    context.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    });
  };
  if (line.fill && line.mirrored) {
    trace([...upper, ...[...lower].reverse()]);
    context.closePath();
    context.globalAlpha = line.fill.opacity;
    context.fillStyle = ink(input, line.fill.colour);
    context.fill();
    context.globalAlpha = 1;
  }
  context.strokeStyle = ink(input, line.colour);
  context.lineWidth = line.width;
  context.lineJoin = 'round';
  context.setLineDash(line.dash ?? []);
  [upper, lower].forEach((points) => {
    if (points.length > 0) {
      trace(points);
      context.stroke();
    }
  });
  context.setLineDash([]);
  if (line.points) {
    const { every, ring, drop } = line.points;
    upper.forEach(([x, y], index) => {
      if (index % every !== 0) {
        return;
      }
      context.strokeStyle = ink(input, drop);
      context.lineWidth = 0.6;
      context.setLineDash([2, 2]);
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x, middle);
      context.stroke();
      context.setLineDash([]);
      context.strokeStyle = ink(input, ring);
      context.lineWidth = 1;
      context.beginPath();
      context.arc(x, y, 2.4, 0, Math.PI * 2);
      context.stroke();
    });
  }
  if (line.branches) {
    const { every, colour } = line.branches;
    context.strokeStyle = ink(input, colour);
    context.lineWidth = Math.max(0.6, line.width * 0.45);
    context.beginPath();
    upper.forEach(([x, y], index) => {
      if (index % every !== Math.floor(every / 2)) {
        return;
      }
      const lift = (y - middle) * 0.5;
      context.moveTo(x, y);
      context.quadraticCurveTo(x + 10, y - lift - 4, x + 22, y - lift * 0.4);
    });
    context.stroke();
  }
  if (line.highlight) {
    context.strokeStyle = ink(input, line.highlight);
    context.lineWidth = Math.max(0.4, line.width * 0.3);
    trace(upper);
    context.stroke();
  }
};

const bandPattern = (input: IWaveArtInput, band: IWaveBand) => {
  if (!band.texture) {
    return undefined;
  }
  const image = artImage(
    input.worn.pack,
    band.texture,
    input.worn.pictures[band.texture],
  );
  const pattern = image
    ? input.context.createPattern(image, 'repeat')
    : undefined;
  if (!image || !pattern) {
    return undefined;
  }
  const scale = band.tile / Math.max(1, image.naturalWidth);
  pattern.setTransform(new DOMMatrix().scale(scale, scale));
  return pattern;
};

const paintBand = (input: IWaveArtInput, band: IWaveBand) => {
  const { context, box } = input;
  const middle = middleOf(box);
  const reach = box.height / 2 - 1;
  const count = Math.max(24, Math.min(200, Math.round(box.width / 4)));
  const values = envelope(input.wave, count);
  const xAt = (index: number) =>
    box.x + (index / Math.max(1, count - 1)) * box.width;
  const centre = (index: number) =>
    band.swing > 0
      ? middle +
        Math.sin((index / count) * Math.PI * 2 * band.swing) *
          values[index] *
          reach *
          0.6
      : middle;
  const thick = (index: number) =>
    band.floor + values[index] * (1 - band.floor);
  context.beginPath();
  values.forEach((_, index) => {
    const y = centre(index) - thick(index) * band.up * reach;
    if (index === 0) {
      context.moveTo(xAt(index), y);
    } else {
      context.lineTo(xAt(index), y);
    }
  });
  for (let index = count - 1; index >= 0; index -= 1) {
    context.lineTo(
      xAt(index),
      centre(index) + thick(index) * band.down * reach,
    );
  }
  context.closePath();
  context.fillStyle = bandPattern(input, band) ?? ink(input, band.colour);
  context.fill();
  if (band.edge) {
    context.strokeStyle = ink(input, band.edge);
    context.lineWidth = 0.8;
    context.stroke();
  }
};

const paintLayers = (input: IWaveArtInput, layers: IWaveLayers) => {
  const { context, box } = input;
  const count = Math.max(24, Math.min(160, Math.round(box.width / 5)));
  const values = soften(resample(input.bands, count), 1);
  const floor = box.y + box.height;
  const rise = box.height - 2;
  layers.colours.forEach((colour, layer) => {
    const share = 1 - layer / layers.colours.length;
    context.beginPath();
    context.moveTo(box.x, floor);
    values.forEach((value, index) => {
      context.lineTo(
        box.x + (index / (count - 1)) * box.width,
        floor - clamp01(value) * rise * share,
      );
    });
    context.lineTo(box.x + box.width, floor);
    context.closePath();
    context.fillStyle = ink(input, colour);
    context.fill();
    if (layers.edgeWidth > 0) {
      context.strokeStyle = ink(input, layers.edge);
      context.lineWidth = layer === 0 ? layers.edgeWidth : layers.edgeWidth / 2;
      context.stroke();
    }
  });
};

const paintRipples = (input: IWaveArtInput, ripples: IWaveRipples) => {
  const { context, box } = input;
  const middle = middleOf(box);
  const count = Math.max(24, Math.min(200, Math.round(box.width / 4)));
  const values = envelope(input.wave, count);
  const half = ripples.count / 2;
  context.lineWidth = ripples.width;
  context.strokeStyle = ink(input, ripples.colour);
  for (let line = 0; line < ripples.count; line += 1) {
    const rank = line < half ? line - half : line - half + 1;
    const opacity = 0.8 - (Math.abs(rank) / (half + 1)) * 0.55;
    context.globalAlpha = Math.max(0.1, opacity);
    context.beginPath();
    values.forEach((value, index) => {
      const x = box.x + (index / (count - 1)) * box.width;
      const y = middle + rank * ripples.spacing * (1 + value * 1.6);
      const clamped = Math.max(box.y + 1, Math.min(box.y + box.height - 1, y));
      if (index === 0) {
        context.moveTo(x, clamped);
      } else {
        context.lineTo(x, clamped);
      }
    });
    context.stroke();
  }
  context.globalAlpha = 1;
};

const paintFigures = (input: IWaveArtInput) => {
  input.art.figures.forEach((figure) => {
    switch (figure.kind) {
      case 'bars':
        paintBars(input, figure);
        break;
      case 'line':
        paintLine(input, figure);
        break;
      case 'band':
        paintBand(input, figure);
        break;
      case 'layers':
        paintLayers(input, figure);
        break;
      default:
        paintRipples(input, figure);
    }
  });
};

/**
 * A canvas of its own for the figures when a state colours them, so the
 * colour lies over the figures alone and the pack's ground keeps its own.
 */
let stateLayer: HTMLCanvasElement | undefined;

const paintTinted = (input: IWaveArtInput, stateInk: string) => {
  const { context } = input;
  stateLayer ??= document.createElement('canvas');
  if (
    stateLayer.width !== context.canvas.width ||
    stateLayer.height !== context.canvas.height
  ) {
    stateLayer.width = context.canvas.width;
    stateLayer.height = context.canvas.height;
  }
  const layer = stateLayer.getContext('2d');
  if (!layer) {
    paintFigures(input);
    return;
  }
  layer.setTransform(1, 0, 0, 1, 0, 0);
  layer.clearRect(0, 0, stateLayer.width, stateLayer.height);
  layer.setTransform(context.getTransform());
  paintFigures({ ...input, context: layer });
  layer.globalCompositeOperation = 'source-atop';
  layer.globalAlpha = 0.85;
  layer.fillStyle = stateInk;
  layer.fillRect(input.box.x, input.box.y, input.box.width, input.box.height);
  layer.globalCompositeOperation = 'source-over';
  layer.globalAlpha = 1;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.drawImage(stateLayer, 0, 0);
  context.restore();
};

/** One frame of the top wave in the pack's own drawing. */
const paintWaveArt = (input: IWaveArtInput) => {
  const { context, box } = input;
  context.save();
  context.beginPath();
  context.rect(box.x, box.y, box.width, box.height);
  context.clip();
  paintGround(input);
  paintAxis(input);
  if (input.stateInk) {
    paintTinted(input, input.stateInk);
  } else {
    paintFigures(input);
  }
  context.restore();
};

export default paintWaveArt;
