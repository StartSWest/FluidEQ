/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IStripBand } from '../common/waveStrip';
import { stripPicture } from './waveStripPictures';
import { lineOf, snapTo, type IStage } from './waveStripKit';

/** A strip's band (`waveStrip.ts`): a picture between two lines, stretched to fill it or uncovered by it. */

/** A band is laid in slices this many units wide, on whole device pixels. */
const BAND_SLICE = 2;

/** The two lines read once a frame, at the edge of each slice. */
interface IBandLines {
  start: number;
  slice: number;
  top: number[];
  foot: number[];
}

const readLines = (stage: IStage, band: IStripBand): IBandLines => {
  const top = lineOf(stage, band.top);
  const foot = lineOf(stage, band.foot);
  const { pixel, width } = stage;
  const slice = Math.max(1, Math.round(BAND_SLICE / pixel)) * pixel;
  const start = snapTo(stage, band.inset);
  const count = Math.max(1, Math.ceil((width - start * 2) / slice));
  const lines: IBandLines = { start, slice, top: [], foot: [] };
  for (let index = 0; index <= count; index += 1) {
    const x = Math.min(width - start, start + index * slice);
    const y = top(x);
    lines.top.push(y);
    lines.foot.push(Math.max(y, foot(x)));
  }
  return lines;
};

/** The figure between the lines as a path. */
const traceBand = (stage: IStage, { start, slice, top, foot }: IBandLines) => {
  const { context, width } = stage;
  const last = top.length - 1;
  const xAt = (index: number) => Math.min(width - start, start + index * slice);
  context.beginPath();
  for (let index = 0; index <= last; index += 1) {
    context.lineTo(xAt(index), top[index]);
  }
  for (let index = last; index >= 0; index -= 1) {
    context.lineTo(xAt(index), foot[index]);
  }
  context.closePath();
};

/** The whole picture laid along the strip, going by with the song. */
const paintStill = (stage: IStage, band: IStripBand) => {
  const { context, width, height, gone } = stage;
  const picture = stripPicture(stage.pictures, band.picture, band.tile, height);
  if (!picture) {
    return;
  }
  for (let x = -(gone % band.tile); x < width; x += band.tile) {
    // Edge to edge on whole device pixels, or each joint shows as a line.
    const from = snapTo(stage, x);
    const to = snapTo(stage, x + band.tile);
    context.drawImage(picture, from, 0, to - from, height);
  }
};

const paintStretched = (stage: IStage, band: IStripBand, lines: IBandLines) => {
  const { context, height, pixel } = stage;
  const picture = stripPicture(
    stage.pictures,
    band.picture,
    band.tile,
    height,
    2,
  );
  if (!picture) {
    return;
  }
  const { start, slice, top, foot } = lines;
  const perUnit = picture.width / (band.tile * 2);
  const shift = stage.gone % band.tile;
  for (let index = 0; index < top.length - 1; index += 1) {
    const from = (top[index] + top[index + 1]) / 2;
    const thick = (foot[index] + foot[index + 1]) / 2 - from;
    if (thick > 0) {
      const x = start + index * slice;
      // The slope runs past a slice's own height: the path trims what is over.
      const spill =
        Math.max(
          Math.abs(top[index + 1] - top[index]),
          Math.abs(foot[index + 1] - foot[index]),
        ) + pixel;
      context.drawImage(
        picture,
        ((x + shift) % band.tile) * perUnit,
        0,
        slice * perUnit,
        picture.height,
        x,
        from - spill,
        slice,
        thick + spill * 2,
      );
    }
  }
};

const paintBand = (stage: IStage, band: IStripBand) => {
  const { context } = stage;
  const lines = readLines(stage, band);
  context.save();
  traceBand(stage, lines);
  context.clip();
  if (band.how === 'still') {
    paintStill(stage, band);
  } else {
    paintStretched(stage, band, lines);
  }
  context.restore();
};

export default paintBand;
