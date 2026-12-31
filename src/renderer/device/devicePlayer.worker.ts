/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { paintDevice } from './devicePaint';
import { readMarkup, type IMarkNode } from './deviceMarkup';
import {
  createDevicePictures,
  picturesNamed,
  type IDevicePictures,
} from './devicePictures';
import createDeviceSheets from './deviceSheets';
import { startEar } from './deviceEars';
import type {
  TDeviceEar,
  IDesignAnswer,
  IDeviceFrame,
  IDeviceState,
  TFromPlayer,
  TToPlayer,
} from './devicePiece';
import {
  hearChannels,
  type IChannelLine,
  type IChannelsJoined,
} from '../audio/channelLine';
import { hearSound, type IOwnHearing } from '../graph/listening/ownHearing';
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
 * What comes back the same, letter by letter, is not painted again: a value
 * turned or a pointer passing over the controls changes the first drawing less
 * often than not.
 *
 * One frame at a time: a frame that arrives while one is being drawn takes the
 * place of any that waits, so a slow PC draws fewer and is never behind. And
 * drawn is not when it was written here, which costs nothing, but when the
 * screen has taken it: without that wait the graphics process was handed
 * drawings faster than it paints them, and four seconds of music left it half
 * a minute of them, a gigabyte held, and the whole window behind in the line
 * (2026-12-24).
 *
 * PUT AWAY, IT KEEPS ITS PICTURE AND NOTHING ELSE (`rest`). A window minimised
 * or closed to the tray is there for hours, and every device of its theme went
 * on holding what it draws with: its open pictures at four bytes a pixel, a
 * ground as large as itself, its sheets, and a second thread with the theme's
 * code. All of that is made again from what this thread was last told. The
 * canvas is not let go: the frame Windows shows as the window comes back is
 * the last one the page painted, before a line of the page has run, and a
 * canvas whose thread had ended was a white hole in it (the scenes' own
 * lesson, `useSceneRunner.ts`). So what is seen first is what was left, and
 * the drawing made anew takes its place whole.
 */

const scope = globalThis as unknown as {
  onmessage: ((event: MessageEvent<TToPlayer>) => void) | null;
  postMessage(value: TFromPlayer): void;
  requestAnimationFrame(callback: () => void): number;
};
relayUncaughtErrors(globalThis as unknown as IWorkerScope);

let canvas: OffscreenCanvas | undefined;
let context: OffscreenCanvasRenderingContext2D | null = null;
/** The second sheet, where the page keeps `live` apart from `still`. */
let over: OffscreenCanvasRenderingContext2D | null = null;
let design: MessagePort | undefined;
let pictures: IDevicePictures | undefined;
let state: IDeviceState | undefined;
let frame: IDeviceFrame = { t: 0, playing: false, r: {} };
/** The canvas asked for, and the drawing's own size, which it is scaled from. */
let asked = { width: 0, height: 0, units: 0 };
let ground: OffscreenCanvas | undefined;
let names: Map<string, IMarkNode> | undefined;
let isStillOld = true;
/** What the drawing on its way was asked for: the page's state, and a size. */
let drawing: typeof asked & { of?: IDeviceState } = asked;
/** What stands on the ground, for which of those, and on the canvas over it. */
let onGround = { still: '', live: '', win: '', width: 0, height: 0, units: 0 };
let isDrawing = false;
let isWaiting = false;
/** The screen has taken the last drawing: the next is not begun before. */
let isTaken = true;
let isShown = false;
const sheets = createDeviceSheets();
/** The ground was let go with a rest: the next drawing makes it again. */
let isGroundGone = false;
/**
 * One more at each rest. A drawing waits for its pictures to open, and one
 * begun before a rest is nobody's after it: painted all the same, it stood on
 * the canvas over a ground that was gone. None can begin during one.
 */
let turns = 0;

const paintOn = (
  target: OffscreenCanvasRenderingContext2D,
  nodes: readonly IMarkNode[],
  scale: number,
  open: IDevicePictures['open'],
  under?: ReadonlyMap<string, IMarkNode>,
) => {
  target.setTransform(scale, 0, 0, scale, 0, 0);
  return paintDevice({
    context: target,
    width: target.canvas.width,
    height: target.canvas.height,
    nodes,
    pictures: open,
    sheet: sheets.sheet,
    names: under,
  });
};

const ask = () => {
  if (isDrawing || !isTaken) {
    isWaiting = true;
    return;
  }
  if (!design || !state || !canvas || asked.width < 1) {
    return;
  }
  isDrawing = true;
  isWaiting = false;
  drawing = { of: state, ...asked };
  design.postMessage({ state, frame, still: isStillOld });
  isStillOld = false;
};

/** A drawing was made: the next one waits for the screen's next frame. */
const waitForScreen = () => {
  isTaken = false;
  scope.requestAnimationFrame(() => {
    isTaken = true;
    if (isWaiting || isStillOld) {
      ask();
    }
  });
};

const show = async (answer: IDesignAnswer) => {
  if (!canvas || !context || !pictures) {
    return;
  }
  const turn = turns;
  const { of, width, height, units } = drawing;
  const win = of?.win ?? '';
  const still = answer.still ?? onGround.still;
  // Unless it is the drawing that stands there already, at the same size.
  const isGroundOld =
    answer.still !== undefined &&
    (isGroundGone ||
      !(
        still === onGround.still &&
        win === onGround.win &&
        width === onGround.width &&
        height === onGround.height &&
        units === onGround.units
      ));
  if (!isGroundOld && answer.live === onGround.live) {
    return;
  }
  const live = readMarkup(answer.live);
  const stillNodes = isGroundOld ? readMarkup(still) : [];
  const plate = `parts/plate-${win}.webp`;
  const named = picturesNamed(live, picturesNamed(stillNodes));
  if (isGroundOld) {
    named.add(plate);
    if (win !== onGround.win) {
      pictures.shed();
    }
  }
  // Nothing is drawn until every picture in it is open: a device seen filling
  // in part by part reads as broken. What stands there stays until then.
  const opening = pictures.bring(named);
  if (opening) {
    await opening;
    if (turn !== turns) {
      return;
    }
  }
  const scale = width / units;
  [canvas, over?.canvas].forEach((one) => {
    if (one && (one.width !== width || one.height !== height)) {
      one.width = width;
      one.height = height;
    }
  });
  if (isGroundOld) {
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
    const under = still.includes(plate) ? undefined : pictures.open.get(plate);
    if (under) {
      on.drawImage(under, 0, 0, width, height);
    }
    names = paintOn(on, stillNodes, scale, pictures.open);
    isGroundGone = false;
  }
  const top = over ?? context;
  top.reset();
  if (!over && ground) {
    top.drawImage(ground, 0, 0);
  }
  paintOn(top, live, scale, pictures.open, names);
  const isResized = width !== onGround.width || height !== onGround.height;
  onGround = { still, live: answer.live, win, width, height, units };
  if (isResized) {
    scope.postMessage({ kind: 'stands', width, height });
  }
  waitForScreen();
};

const answered = async (answer: IDesignAnswer) => {
  const turn = turns;
  let { failed } = answer;
  if (failed === undefined) {
    try {
      await show(answer);
    } catch (error) {
      failed = error instanceof Error ? error.message : String(error);
    }
  }
  if (turn !== turns) {
    // Its pictures came open after every one had been let go.
    if (!design) {
      pictures?.shed();
    }
    return;
  }
  isDrawing = false;
  if (failed !== undefined) {
    scope.postMessage({ kind: 'failed', message: failed });
    return;
  }
  if (!isShown) {
    isShown = true;
    scope.postMessage({ kind: 'shown' });
  }
  if (isWaiting || isStillOld) {
    ask();
  }
};

/** Answers are taken from the design in use, and from no other. */
const listenTo = (port: MessagePort) => {
  design = port;
  port.onmessage = (event: MessageEvent<IDesignAnswer>) => {
    // One let go with a rest may have an answer on its way still.
    if (design === port) {
      answered(event.data);
    }
  };
};

/** The window is put away: all a drawing is made with, and never the canvas. */
const rest = () => {
  turns += 1;
  design?.close();
  design = undefined;
  pictures?.shed();
  sheets.shed();
  if (ground) {
    // Emptied by its size, at once: forgotten alone, it is held until this
    // thread next clears up, and a thread with nothing to draw does not.
    ground.width = 0;
    ground.height = 0;
    ground = undefined;
  }
  isGroundGone = true;
  isDrawing = false;
  isWaiting = false;
};

/** It is back: the whole drawing again, as this thread was last told it. */
const wake = (port: MessagePort) => {
  listenTo(port);
  isDrawing = false;
  isStillOld = true;
  ask();
};

/** The sound heard here, while the page may be held (`soundLine.ts`). */
let hearing: IOwnHearing | undefined;
/** The page has told it a frame: one drawn ahead of its look is told none. */
let isTold = false;
/**
 * Seconds its own time has run past the page's, which stood still while it
 * was held: kept, or what turns with it would turn back.
 */
let aheadS = 0;
/** The last drawing was of its own hearing: the page's clock is behind it. */
let isAhead = false;

/** Each channel's level meanwhile, for a meter that shows them. */
let line: IChannelLine | undefined;
const hearLine = (channels: IChannelsJoined | undefined) => {
  line?.stop();
  line = channels && hearChannels(channels);
};

const hear = (port: MessagePort, ear: TDeviceEar) => {
  hearing?.stop();
  const read = startEar(ear, () => line?.shown());
  let before: number | undefined;
  const own = hearSound(port, (heard, now) => {
    const elapsedMs = before === undefined ? 0 : now - before;
    before = now;
    // Read from the first moment, so its falls and its history stand where
    // the page's do by the time it is drawn from.
    const r = read(heard, now, own.heardMs(), frame.r);
    if (isTold && own.isOwn()) {
      // Its time stands still in silence, as the page's does.
      const playing = heard.points.length > 0;
      const stepS = playing ? Math.min(0.1, elapsedMs / 1000) : 0;
      frame = { t: frame.t + stepS, playing, r };
      isAhead = true;
      ask();
    }
  });
  hearing = own;
};

scope.onmessage = ({ data }) => {
  if (data.kind === 'open') {
    ({ canvas } = data);
    context = canvas.getContext('2d');
    over = data.over?.getContext('2d') ?? null;
    listenTo(data.design);
    pictures = createDevicePictures(data.pictures);
    ask();
  } else if (data.kind === 'size') {
    const { width, height, units } = data;
    isStillOld ||= width !== asked.width || height !== asked.height;
    asked = { width, height, units };
    // A size comes right after the state it goes with, whose drawing may be on
    // its way already: that one is painted at it. A drawing of a state that is
    // over keeps the size it was made for.
    if (drawing.of === state) {
      drawing = { of: state, ...asked };
    }
    ask();
  } else if (data.kind === 'state') {
    state = data.state;
    isStillOld = true;
    ask();
  } else if (data.kind === 'hear') {
    hear(data.port, data.ear);
  } else if (data.kind === 'channels') {
    hearLine(data.channels);
  } else if (data.kind === 'deafen') {
    hearing?.stop();
    hearing = undefined;
    hearLine(undefined);
  } else if (data.kind === 'rest') {
    rest();
  } else if (data.kind === 'wake') {
    wake(data.design);
  } else {
    isTold = true;
    if (isAhead) {
      aheadS = frame.t - data.frame.t;
    }
    // What it hears itself is newer than what the page has read of it.
    if (!hearing?.isOwn()) {
      isAhead = false;
      frame = { ...data.frame, t: data.frame.t + aheadS };
      ask();
    }
    hearing?.pageTold();
  }
};
