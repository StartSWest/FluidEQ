/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a theme's device paints, and what it leaves as it stands
 * (`devicePlayer.worker.ts`): a value turned or a pointer passing over the
 * controls asks for the whole drawing again, which most often comes back the
 * same letter by letter; and a picture is opened when a drawing first names
 * it, not every one the piece brings for its two windows.
 */

import type {
  IDesignAnswer,
  IDesignAsk,
  IDeviceState,
  TFromPlayer,
  TToPlayer,
} from '../../../renderer/device/devicePiece';

interface IPainted {
  nodes: unknown[];
  context?: { canvas: unknown };
}
const mockPaint = jest.fn((_given: IPainted) => new Map());
jest.mock('../../../renderer/device/devicePaint', () => ({
  paintDevice: (given: IPainted) => mockPaint(given),
}));
jest.mock('../../../renderer/graph/workerErrors', () => ({
  relayUncaughtErrors: () => undefined,
}));
// The painting is not done here, so no sheet is ever taken: only that they are
// given back is seen.
const mockShedSheets = jest.fn();
jest.mock('../../../renderer/device/deviceSheets', () => ({
  __esModule: true,
  default: () => ({ sheet: jest.fn(), shed: mockShedSheets }),
}));

/** A canvas that only keeps its size. */
const fakeCanvas = (width: number, height: number) => {
  const made = { width, height, getContext: () => context };
  const context = {
    canvas: made,
    reset: () => undefined,
    setTransform: () => undefined,
    drawImage: () => undefined,
  };
  return made;
};

/** A file whose bytes are its name, read at once: Node's own waits. */
const fakeFile = ([bytes]: [ArrayBuffer]) => ({
  name: new TextDecoder().decode(bytes),
});

const opened: string[] = [];
const closed: string[] = [];
const said: TFromPlayer[] = [];
const asks: IDesignAsk[] = [];
const scope = globalThis as unknown as {
  onmessage: (event: { data: TToPlayer }) => void;
  postMessage: (said: TFromPlayer) => void;
  requestAnimationFrame: (callback: () => void) => number;
  OffscreenCanvas: unknown;
  Blob: unknown;
  createImageBitmap: unknown;
};
const port = {
  onmessage: (_event: { data: IDesignAnswer }) => {},
  postMessage: (ask: IDesignAsk) => asks.push(ask),
  close: jest.fn(),
};
const canvas = fakeCanvas(1, 1);
const over = fakeCanvas(1, 1);
/** Which canvas each painting went on, in order. */
const paintedOn = () =>
  mockPaint.mock.calls.map(([{ context }]) =>
    context?.canvas === over ? 'over' : 'under',
  );

const tell = (data: TToPlayer) => scope.onmessage({ data });
/** What the worker waits for the screen with. */
let frames: (() => void)[] = [];
/** The screen takes the drawing that was made. */
const screen = () => {
  const due = frames;
  frames = [];
  due.forEach((callback) => callback());
};
/** The design answers, and what the player does with it is done. */
const drawn = async (given: IDesignAnswer) => {
  port.onmessage({ data: given });
  for (let turn = 0; turn < 12; turn += 1) {
    await Promise.resolve();
  }
};
/** The same, and the screen has taken it. */
const answer = async (given: IDesignAnswer) => {
  await drawn(given);
  screen();
};
const stateIn = (win: 'a' | 'b', v: Record<string, unknown> = {}) =>
  ({
    win,
    lang: 'en',
    on: true,
    v,
    x: {},
    w: {},
    was: {},
    size: {},
  }) as IDeviceState;
const turn = (value: number) =>
  tell({ kind: 'state', state: stateIn('a', { dial: value }) });
const music = (t: number) =>
  tell({ kind: 'frame', frame: { t, playing: true, r: {} } });
const size = (width: number) =>
  tell({ kind: 'size', width, height: width / 2, units: 400 });

const STILL = '<rect width="400" height="200"/>';
const LIVE = '<circle r="4"/>';

beforeEach(() => {
  jest.resetModules();
  mockPaint.mockClear();
  mockShedSheets.mockClear();
  port.close.mockClear();
  [opened, closed, said, asks].forEach((list) => {
    list.length = 0;
  });
  frames = [];
  scope.postMessage = (what) => said.push(what);
  scope.requestAnimationFrame = (callback) => frames.push(callback);
  scope.OffscreenCanvas = jest.fn(fakeCanvas);
  scope.Blob = jest.fn(fakeFile);
  scope.createImageBitmap = async ({ name }: { name: string }) => {
    if (name === 'broken') {
      throw new Error('not a picture');
    }
    opened.push(name);
    return { name, close: () => closed.push(name) };
  };
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- the worker takes its scope as it loads, afresh for each case
  require('../../../renderer/device/devicePlayer.worker');
  const bytes = (name: string) =>
    new TextEncoder().encode(name).buffer as ArrayBuffer;
  tell({
    kind: 'open',
    canvas: canvas as unknown as OffscreenCanvas,
    design: port as unknown as MessagePort,
    pictures: {
      'plate-a.webp': bytes('plate a'),
      'plate-b.webp': bytes('plate b'),
      'lamp.webp': bytes('lamp'),
      'needle.webp': bytes('needle'),
      'bad.webp': bytes('broken'),
    },
  });
  size(800);
  turn(1);
});

it('paints the ground and the music’s part over it, and says it is shown', async () => {
  expect(asks).toHaveLength(1);
  expect(asks[0].still).toBe(true);
  await answer({ still: STILL, live: LIVE });
  expect(mockPaint).toHaveBeenCalledTimes(2);
  expect(said[said.length - 1]).toEqual({ kind: 'shown' });
  expect(canvas.width).toBe(800);
});

it('says what size it is painted at, once for each size', async () => {
  const sizes = () => said.filter(({ kind }) => kind === 'stands');
  await answer({ still: STILL, live: LIVE });
  // Before it is shown: whoever hears that knows how large it stands.
  expect(said.map(({ kind }) => kind)).toEqual(['stands', 'shown']);
  expect(sizes()).toEqual([
    { kind: 'stands', width: 800, height: canvas.height },
  ]);
  turn(2);
  await answer({ still: `${STILL}<circle r="9"/>`, live: LIVE });
  expect(sizes()).toHaveLength(1);
  size(600);
  await answer({ still: STILL, live: LIVE });
  expect(sizes()).toHaveLength(2);
  expect(sizes()[1]).toMatchObject({ width: 600 });
});

it('paints nothing for a value that changes nothing in the drawing', async () => {
  await answer({ still: STILL, live: LIVE });
  mockPaint.mockClear();
  turn(2);
  expect(asks[asks.length - 1].still).toBe(true);
  await answer({ still: STILL, live: LIVE });
  expect(mockPaint).not.toHaveBeenCalled();
  // Control: one that changes it is painted, ground and music's part.
  turn(3);
  await answer({ still: `${STILL}<path d="M0 0"/>`, live: LIVE });
  expect(mockPaint).toHaveBeenCalledTimes(2);
});

it('paints the music’s part alone when only that has moved, and not when it has not', async () => {
  await answer({ still: STILL, live: LIVE });
  mockPaint.mockClear();
  music(1);
  expect(asks[asks.length - 1].still).toBe(false);
  await answer({ live: LIVE });
  expect(mockPaint).not.toHaveBeenCalled();
  music(2);
  await answer({ live: '<circle r="5"/>' });
  expect(mockPaint).toHaveBeenCalledTimes(1);
});

it('paints the same drawing again at another size', async () => {
  await answer({ still: STILL, live: LIVE });
  mockPaint.mockClear();
  size(1000);
  await answer({ still: STILL, live: LIVE });
  expect(mockPaint).toHaveBeenCalledTimes(2);
  expect(canvas.width).toBe(1000);
});

it('draws a state at the size that comes right after it, and once', async () => {
  size(1200);
  await answer({ still: STILL, live: LIVE });
  expect(canvas.width).toBe(1200);
  expect(mockPaint).toHaveBeenCalledTimes(2);
  // Asked again, because the size was new: nothing is left to paint.
  expect(asks).toHaveLength(2);
  await answer({ still: STILL, live: LIVE });
  expect(mockPaint).toHaveBeenCalledTimes(2);
});

it('draws a state that is over at its own size, never at the next one’s', async () => {
  turn(2);
  size(1200);
  await answer({ still: STILL, live: LIVE });
  expect(canvas.width).toBe(800);
  await answer({ still: `${STILL}<path d="M2 2"/>`, live: LIVE });
  expect(canvas.width).toBe(1200);
});

it('opens the pictures of the window it stands in, and others as they are named', async () => {
  await answer({ still: STILL, live: LIVE });
  expect(opened).toEqual(['plate a']);
  music(1);
  const lamp = '<g><image href="parts/lamp.webp" width="9" height="9"/></g>';
  await answer({ live: lamp });
  expect(opened).toEqual(['plate a', 'lamp']);
  // Open already: the next frame waits for nothing.
  music(2);
  await answer({ live: `${lamp}<circle r="1"/>` });
  expect(opened).toHaveLength(2);
});

it('lets go of one window’s pictures as it changes to the other', async () => {
  await answer({ still: STILL, live: LIVE });
  tell({ kind: 'state', state: stateIn('b') });
  await answer({ still: STILL, live: LIVE });
  expect(closed).toEqual(['plate a']);
  expect(opened).toEqual(['plate a', 'plate b']);
});

it('draws nothing until a new picture is open, and one frame at a time meanwhile', async () => {
  await answer({ still: STILL, live: LIVE });
  mockPaint.mockClear();
  let open: () => void = () => {};
  scope.createImageBitmap = () =>
    new Promise((resolve) => {
      open = () => resolve({ close: () => undefined });
    });
  music(1);
  await answer({ live: '<image href="parts/needle.webp"/>' });
  expect(mockPaint).not.toHaveBeenCalled();
  const before = asks.length;
  music(2);
  music(3);
  expect(asks).toHaveLength(before);
  open();
  await answer({ live: LIVE });
  expect(mockPaint).toHaveBeenCalled();
  expect(asks.length).toBeGreaterThan(before);
});

it('begins no drawing before the screen has taken the last, and then only the newest', async () => {
  await drawn({ still: STILL, live: LIVE });
  const before = asks.length;
  // As the music hands them over, faster than they are painted: written here
  // in no time, they were half a minute of work for the graphics process.
  music(1);
  music(2);
  music(3);
  expect(asks).toHaveLength(before);
  screen();
  expect(asks).toHaveLength(before + 1);
  expect(asks[before].frame.t).toBe(3);
});

it('waits for no screen after a drawing that was the same', async () => {
  await answer({ still: STILL, live: LIVE });
  turn(2);
  await drawn({ still: STILL, live: LIVE });
  expect(frames).toHaveLength(0);
  const before = asks.length;
  music(1);
  expect(asks).toHaveLength(before + 1);
});

it('says so when a picture cannot be opened, so that the page goes back to FluidEQ’s own', async () => {
  await answer({ still: `${STILL}<image href="parts/bad.webp"/>`, live: LIVE });
  expect(said).toEqual([{ kind: 'failed', message: 'not a picture' }]);
  expect(mockPaint).not.toHaveBeenCalled();
});

it('passes over a picture the piece brought no file for', async () => {
  await answer({
    still: `${STILL}<image href="parts/none.webp"/>`,
    live: LIVE,
  });
  expect(said[said.length - 1]).toEqual({ kind: 'shown' });
});

describe('a drawing the page lays something of its own into the middle of', () => {
  beforeEach(async () => {
    // Opened anew with a second canvas, as the graph's line and nodes are.
    tell({
      kind: 'open',
      canvas: canvas as unknown as OffscreenCanvas,
      over: over as unknown as OffscreenCanvas,
      design: port as unknown as MessagePort,
      pictures: {},
    });
    await answer({ still: STILL, live: LIVE });
    mockPaint.mockClear();
  });

  it('has its nodes painted alone, on their own canvas, as a pointer passes over one', async () => {
    turn(2);
    await answer({ still: STILL, live: '<circle r="6"/>' });
    expect(paintedOn()).toEqual(['over']);
  });

  it('has both painted as a node is dragged, and neither where nothing moved', async () => {
    turn(2);
    await answer({ still: `${STILL}<path d="M1 1"/>`, live: LIVE });
    expect(paintedOn()).toEqual(['under', 'over']);
    mockPaint.mockClear();
    turn(3);
    await answer({ still: `${STILL}<path d="M1 1"/>`, live: LIVE });
    expect(paintedOn()).toEqual([]);
  });

  it('keeps both canvases one size', async () => {
    size(1000);
    await answer({ still: STILL, live: LIVE });
    expect([canvas.width, over.width]).toEqual([1000, 1000]);
    expect(paintedOn()).toEqual(['under', 'over']);
  });
});

describe('while the page is held', () => {
  let now = 0;
  const line = { onmessage: null, close: jest.fn() } as unknown as MessagePort;
  const say = (data: unknown) =>
    line.onmessage?.({ data } as MessageEvent<unknown>);
  const loud = (peak: number) => ({
    kind: 'frame',
    frame: {
      audioMs: now,
      reference: undefined,
      points: Float32Array.of(-10, -10),
      graphPoints: Float32Array.of(-10),
      finePoints: undefined,
      waveform: new Float32Array(4),
      channelPeaks: [peak, peak],
      channelAverages: [peak / 2, peak / 2],
      channelSamples: [],
      stereo: undefined,
      music: undefined,
      figure: undefined,
    },
  });
  const hears = () => {
    tell({ kind: 'hear', port: line, ear: 'front-column' });
    say({
      kind: 'axes',
      axes: { points: [100, 200], graphPoints: [100], finePoints: [] },
      sampleRate: 48_000,
    });
  };
  /** What the design was last asked to draw. */
  const last = () => asks[asks.length - 1].frame;
  /** A moment is heard, asked for, drawn and taken by the screen. */
  const step = async (ms: number, peak: number) => {
    now += ms;
    say(loud(peak));
    await answer({ live: `<circle r="${now}"/>` });
  };
  beforeEach(() => {
    now = 0;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => jest.restoreAllMocks());

  it('goes on by its own ears, and in time that never turns back', async () => {
    size(400);
    turn(1);
    await answer({ still: STILL, live: LIVE });
    hears();
    music(5);
    await answer({ live: LIVE });
    // The page tells it: what it hears is only listened to.
    now = 10;
    say(loud(0.5));
    const told = asks.length;
    // The page falls silent.
    now = 100;
    await step(16, 0.5);
    await step(16, 0.5);
    expect(asks.length).toBeGreaterThan(told);
    expect(last().playing).toBe(true);
    expect(last().t).toBeGreaterThan(5);
    const level = last().r.level as Float32Array;
    expect(level[0]).toBeCloseTo(20 * Math.log10(0.5), 1);
    const reached = last().t;
    // And is back, with a clock that stood still meanwhile.
    tell({ kind: 'deafen' });
    music(5.02);
    await answer({ live: LIVE });
    music(5.04);
    expect(last().t).toBeGreaterThanOrEqual(reached);
  });

  it('shows each channel it showed, as main tells it and not the page', async () => {
    size(400);
    turn(1);
    await answer({ still: STILL, live: LIVE });
    hears();
    const channels = {
      onmessage: null,
      close: jest.fn(),
    } as unknown as MessagePort;
    const names = ['FL', 'C', 'FR'];
    tell({
      kind: 'channels',
      channels: { port: channels, source: 'song', names },
    });
    tell({
      kind: 'frame',
      frame: {
        t: 5,
        playing: true,
        r: { channels: Float32Array.of(-9, -9, -9) },
      },
    });
    await answer({ live: LIVE });
    now = 100;
    await step(16, 0.5);
    await step(16, 0.5);
    const shown = () => [...(last().r.channels as Float32Array)];
    expect(shown()).toEqual([-9, -9, -9]);
    channels.onmessage?.({
      data: names.map((name) => ({
        name,
        peak: name === 'C' ? 0.5 : 0,
        rms: 0,
      })),
    } as MessageEvent<unknown>);
    await step(16, 0.5);
    await step(16, 0.5);
    expect(shown()[1]).toBeCloseTo(20 * Math.log10(0.5), 3);
    expect(shown()[0]).toBeLessThan(-50);
    tell({ kind: 'deafen' });
    expect(channels.close).toHaveBeenCalled();
  });

  it('draws nothing by itself before its place has told it anything', async () => {
    size(400);
    turn(1);
    await answer({ still: STILL, live: LIVE });
    hears();
    const told = asks.length;
    await step(16, 0.5);
    await step(16, 0.5);
    expect(asks).toHaveLength(told);
  });
});

describe('with the window put away', () => {
  /** What the worker made for its ground, last. */
  const ground = () => {
    const made = (scope.OffscreenCanvas as jest.Mock).mock.results;
    return made[made.length - 1].value as { width: number; height: number };
  };
  const settled = async () => {
    for (let step = 0; step < 12; step += 1) {
      await Promise.resolve();
    }
  };
  /** The design begun as the window comes back. */
  const nextDesign = () => {
    const next = {
      onmessage: (_event: { data: IDesignAnswer }) => {},
      postMessage: (ask: IDesignAsk) => asks.push(ask),
      close: jest.fn(),
    };
    return {
      port: next as unknown as MessagePort,
      answer: async (given: IDesignAnswer) => {
        next.onmessage({ data: given });
        await settled();
        screen();
      },
    };
  };

  it('lets go of its pictures and its ground, and leaves its canvas as it stands', async () => {
    await answer({ still: STILL, live: LIVE });
    // Control: held until then.
    expect(closed).toEqual([]);
    expect(mockShedSheets).not.toHaveBeenCalled();
    expect([ground().width, ground().height]).toEqual([800, 400]);

    tell({ kind: 'rest' });
    expect(closed).toEqual(['plate a']);
    // Emptied, not only forgotten.
    expect([ground().width, ground().height]).toEqual([0, 0]);
    expect(mockShedSheets).toHaveBeenCalledTimes(1);
    expect(port.close).toHaveBeenCalledTimes(1);
    // What the window comes back showing.
    expect(canvas.width).toBe(800);
  });

  it('asks for no drawing while it rests, whatever it is told', async () => {
    await answer({ still: STILL, live: LIVE });
    tell({ kind: 'rest' });
    const before = asks.length;
    turn(2);
    music(1);
    size(600);
    screen();
    expect(asks).toHaveLength(before);
  });

  it('takes no answer from the design it let go', async () => {
    await answer({ still: STILL, live: LIVE });
    music(1);
    tell({ kind: 'rest' });
    mockPaint.mockClear();
    // On its way when the design was let go.
    await drawn({ live: '<circle r="7"/>' });
    expect(mockPaint).not.toHaveBeenCalled();
  });

  it('asks for the whole drawing as it comes back, though it was told nothing meanwhile', async () => {
    await answer({ still: STILL, live: LIVE });
    music(1);
    await answer({ live: LIVE });
    // Control: up, with nothing set, only the music's part is asked for.
    expect(asks[asks.length - 1].still).toBe(false);

    tell({ kind: 'rest' });
    const before = asks.length;
    tell({ kind: 'wake', design: nextDesign().port });
    expect(asks).toHaveLength(before + 1);
    expect(asks[before].still).toBe(true);
  });

  it('draws the whole of it again as it comes back, from what it was last told', async () => {
    await answer({ still: STILL, live: LIVE });
    tell({ kind: 'rest' });
    turn(5);
    mockPaint.mockClear();
    const next = nextDesign();
    tell({ kind: 'wake', design: next.port });
    const asked = asks[asks.length - 1];
    expect(asked.still).toBe(true);
    expect(asked.state.v).toEqual({ dial: 5 });

    // The same drawing letter by letter: its ground is gone, so it is painted
    // all the same, with its pictures opened anew.
    await next.answer({ still: STILL, live: LIVE });
    expect(mockPaint).toHaveBeenCalledTimes(2);
    expect(opened).toEqual(['plate a', 'plate a']);
    expect([ground().width, ground().height]).toEqual([800, 400]);

    // Control: and not a second time, now that it stands.
    mockPaint.mockClear();
    turn(6);
    await next.answer({ still: STILL, live: LIVE });
    expect(mockPaint).not.toHaveBeenCalled();
  });

  it('drops a drawing whose pictures were still opening, and those pictures with it', async () => {
    await answer({ still: STILL, live: LIVE });
    mockPaint.mockClear();
    let open: () => void = () => {};
    scope.createImageBitmap = () =>
      new Promise((resolve) => {
        open = () => resolve({ close: () => closed.push('needle') });
      });
    music(1);
    await drawn({ live: '<image href="parts/needle.webp"/>' });
    tell({ kind: 'rest' });
    open();
    await settled();
    expect(mockPaint).not.toHaveBeenCalled();
    expect(closed).toEqual(['plate a', 'needle']);
  });

  it('paints a drawing whose pictures were opening when nothing put it away', async () => {
    // The control of the case above: the same drawing, left alone, is painted.
    await answer({ still: STILL, live: LIVE });
    mockPaint.mockClear();
    let open: () => void = () => {};
    scope.createImageBitmap = () =>
      new Promise((resolve) => {
        open = () => resolve({ close: () => undefined });
      });
    music(1);
    await drawn({ live: '<image href="parts/needle.webp"/>' });
    open();
    await settled();
    expect(mockPaint).toHaveBeenCalledTimes(1);
  });
});
