/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IScenePack } from 'common/scenePacks';
import {
  STUDIO_AGENT_SHAPES,
  type IStudioAgentCloser,
  type TStudioAgentShape,
} from 'common/studioAgent';
import { frequencyTickFormat } from '../graph/ChartController';
import {
  DEFAULT_GRAPH_FREQUENCY_RANGE,
  GRAPH_FREQUENCY_SPANS,
} from '../graph/graphFrequencyRanges';
import { frequencyGridFor } from '../graph/graphPaper';
import { closerRange } from './studioGridCheck';
import { studioPaper, type IStudioPaper } from './studioPaper';
import type { IStudioWave } from './studioWave';

/**
 * A closer look for the member's AI (`look_at_scene`'s `closer`): the scene
 * drawn as a listener sees it after Ctrl and the wheel, with the graph's
 * frequency rules and their names laid over the picture.
 *
 * The band is the grid check's own closer case (`gridCheckCases`): the
 * default span narrowed about the frequency, in the graph's gutters worked
 * out at the panel's size. So a peak the AI sees off its line here is one the
 * grid check would call off, and one a listener would see off.
 */

/** As the scene worker encodes every picture it hands the AI. */
const JPEG_QUALITY = 0.9;

/** The app's own stack, one native family per platform. */
const LABEL_FONT =
  '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Ubuntu, Cantarell, "Noto Sans", "DejaVu Sans", sans-serif';

/**
 * Light rules over a dark edge, so a rule reads over a bright scene as well
 * as over a night: the AI judges a peak against it whatever the scene is.
 */
const EDGE = 'rgba(0, 0, 0, 0.45)';
const MAJOR = 'rgba(255, 255, 255, 0.78)';
const MINOR = 'rgba(255, 255, 255, 0.3)';

export const closerPaper = (
  shape: TStudioAgentShape,
  pack: Pick<IScenePack, 'spectrumRange'>,
  wave: IStudioWave,
  closer: IStudioAgentCloser,
): IStudioPaper => {
  const { width, height } = STUDIO_AGENT_SHAPES[shape];
  const span = GRAPH_FREQUENCY_SPANS[DEFAULT_GRAPH_FREQUENCY_RANGE];
  return studioPaper(
    width,
    height,
    pack,
    wave,
    closerRange(span, closer.hz, closer.times),
  );
};

const rule = (
  context: OffscreenCanvasRenderingContext2D,
  x: number,
  top: number,
  bottom: number,
  ink: string,
) => {
  // Centred on the pixel, so a one-pixel rule is one pixel and not two half
  // ones a JPEG then smears.
  const at = Math.round(x) + 0.5;
  context.strokeStyle = EDGE;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(at, top);
  context.lineTo(at, bottom);
  context.stroke();
  context.strokeStyle = ink;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(at, top);
  context.lineTo(at, bottom);
  context.stroke();
};

/**
 * `image` with the paper's frequency rules over it: every rule the graph
 * draws at this span, the major ones bright and named along the plot's foot
 * as the graph names them. Undefined when the picture cannot be decoded,
 * which a picture the worker just encoded never is.
 */
export const withCloserGrid = async (
  image: Blob,
  paper: IStudioPaper,
  width: number,
  height: number,
): Promise<Blob | undefined> => {
  const bitmap = await createImageBitmap(image);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    return undefined;
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const { margins, padding, frequency } = paper;
  const [low, high] = frequency.domain().map(Number);
  const grid = frequencyGridFor(low, high);
  const { top } = margins;
  const bottom = top + paper.height - padding.bottom;
  const xOf = (hz: number) => margins.left + frequency(hz);
  grid.minor.forEach((hz) => rule(context, xOf(hz), top, bottom, MINOR));
  grid.major.forEach((hz) => rule(context, xOf(hz), top, bottom, MAJOR));
  context.font = LABEL_FONT;
  context.textAlign = 'center';
  context.textBaseline = 'top';
  context.lineJoin = 'round';
  paper.frequencyLabels.forEach((hz) => {
    const name = frequencyTickFormat(hz);
    const x = xOf(hz);
    const y = Math.min(bottom + 4, height - 16);
    context.strokeStyle = EDGE;
    context.lineWidth = 3;
    context.strokeText(name, x, y);
    context.fillStyle = MAJOR;
    context.fillText(name, x, y);
  });
  return canvas.convertToBlob({ type: 'image/jpeg', quality: JPEG_QUALITY });
};
