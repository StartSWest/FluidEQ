/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { paintDevice, type TDeviceSheet } from './devicePaint';
import { readMarkup, type IMarkNode } from './deviceMarkup';
import type {
  IDesignAnswer,
  IDeviceFrame,
  IDeviceState,
  TFromPlayer,
  TToPlayer,
} from './devicePiece';
import { relayUncaughtErrors, type IWorkerScope } from '../graph/workerErrors';

/**
 * Paints a theme's device off the page: asks the design for its drawing
 * (`designLoop.ts`), and paints it on the page's own canvas. What only changes
 * when something is set is painted once and kept; the music's part is painted
 * over a copy of it on every frame, on the same canvas, so that a light laid
 * with `screen` lights the metal under it. A page that lays something of its
 * own between the two (the graph's names, over its line and under its nodes)
 * has them on two canvases instead.
 *
 * One frame at a time: a frame that arrives while one is being drawn takes the
 * place of any that waits, so a slow PC draws fewer and is never behind.
 */

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<TToPlayer>) => void) | null;
  postMessage(value: TFromPlayer): void;
};
relayUncaughtErrors(globalThis as unknown as IWorkerScope);

let canvas: OffscreenCanvas | undefined;
let context: OffscreenCanvasRenderingContext2D | null = null;
/** The second sheet, where the page keeps `live` apart from `still`. */
let over: OffscreenCanvasRenderingContext2D | null = null;
let design: MessagePort | undefined;
let pictures = new Map<string, ImageBitmap>();
let state: IDeviceState | undefined;
let frame: IDeviceFrame = { t: 0, playing: false, r: {} };
/** The canvas asked for, and the drawing's own size, which it is scaled from. */
let asked = { width: 0, height: 0, units: 0 };
let ground: OffscreenCanvas | undefined;
let names: Map<string, IMarkNode> | undefined;
let isStillOld = true;
let isDrawing = false;
let isWaiting = false;
let isShown = false;
/** Its pictures are in: nothing is drawn before. */
let isOpen = false;

/** Sheets for groups, kept from frame to frame: making one is the dear part. */
const sheets: OffscreenCanvas[] = [];
let sheetsOut = 0;
const sheet: TDeviceSheet = (width, height) => {
  let next = sheets[sheetsOut];
  if (!next || next.width !== width || next.height !== height) {
    next = new OffscreenCanvas(width, height);
    sheets[sheetsOut] = next;
  }
  sheetsOut += 1;
  const its = next.getContext('2d');
  if (!its) {
    throw new Error('no canvas for a group');
  }
  its.reset();
  return { canvas: next, context: its };
};

const paintOn = (
  target: OffscreenCanvasRenderingContext2D,
  text: string,
  scale: number,
  under?: ReadonlyMap<string, IMarkNode>,
) => {
  sheetsOut = 0;
  target.setTransform(scale, 0, 0, scale, 0, 0);
  return paintDevice({
    context: target,
    width: target.canvas.width,
    height: target.canvas.height,
    nodes: readMarkup(text),
    pictures,
    sheet,
    names: under,
  });
};

const ask = () => {
  if (isDrawing || !isOpen || !design || !state || !canvas || asked.width < 1) {
    isWaiting = isDrawing;
    return;
  }
  isDrawing = true;
  isWaiting = false;
  design.postMessage({ state, frame, still: isStillOld });
  isStillOld = false;
};

const plateOf = (still: string, win: string) => {
  const name = `parts/plate-${win}.webp`;
  return still.includes(name) ? undefined : pictures.get(name);
};

const show = (answer: IDesignAnswer) => {
  if (!canvas || !context || !state) {
    return;
  }
  const { width, height, units } = asked;
  const scale = width / units;
  [canvas, over?.canvas].forEach((one) => {
    if (one && (one.width !== width || one.height !== height)) {
      one.width = width;
      one.height = height;
    }
  });
  if (answer.still !== undefined) {
    // Kept to be painted over; with a sheet for `live` nothing ever is.
    if (
      !over &&
      (!ground || ground.width !== width || ground.height !== height)
    ) {
      ground = new OffscreenCanvas(width, height);
    }
    const on = over ? context : ground?.getContext('2d');
    if (!on) {
      return;
    }
    on.reset();
    const plate = plateOf(answer.still, state.win);
    if (plate) {
      on.drawImage(plate, 0, 0, width, height);
    }
    names = paintOn(on, answer.still, scale);
  }
  if (over) {
    over.reset();
    paintOn(over, answer.live, scale, names);
    return;
  }
  context.reset();
  if (ground) {
    context.drawImage(ground, 0, 0);
  }
  paintOn(context, answer.live, scale, names);
};

const answered = (answer: IDesignAnswer) => {
  isDrawing = false;
  if (answer.failed !== undefined) {
    scope.postMessage({ kind: 'failed', message: answer.failed });
    return;
  }
  show(answer);
  if (!isShown) {
    isShown = true;
    scope.postMessage({ kind: 'shown' });
  }
  if (isWaiting || isStillOld) {
    ask();
  }
};

const picturesOf = async (given: Readonly<Record<string, ArrayBuffer>>) =>
  new Map(
    await Promise.all(
      Object.entries(given).map(
        async ([name, bytes]): Promise<[string, ImageBitmap]> => [
          `parts/${name}`,
          await createImageBitmap(new Blob([bytes])),
        ],
      ),
    ),
  );

scope.onmessage = async ({ data }) => {
  if (data.kind === 'open') {
    ({ canvas, design } = data);
    context = canvas.getContext('2d');
    over = data.over?.getContext('2d') ?? null;
    design.onmessage = (event: MessageEvent<IDesignAnswer>) =>
      answered(event.data);
    // Nothing is drawn until every picture is in: a device seen filling in
    // part by part reads as broken.
    pictures = await picturesOf(data.pictures);
    isOpen = true;
    ask();
  } else if (data.kind === 'size') {
    const { width, height, units } = data;
    isStillOld ||= width !== asked.width || height !== asked.height;
    asked = { width, height, units };
    ask();
  } else if (data.kind === 'state') {
    state = data.state;
    isStillOld = true;
    ask();
  } else {
    frame = data.frame;
    ask();
  }
};
