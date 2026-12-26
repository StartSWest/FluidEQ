import { createSceneWorkerClient } from '../../../renderer/graph/sceneWorkerClient';
import { SCENE_SETTLED_EVENT } from '../../../renderer/graph/sceneCanvasHold';
import type { IScenePack } from '../../../common/scenePacks';
import type { ISceneFrame } from '../../../renderer/graph/sceneGl';
import type { TSceneWorkerReply } from '../../../renderer/graph/sceneWorkerMessages';
import { reportWorkerError } from '../../../renderer/utils/logger';

jest.mock('../../../renderer/utils/logger', () => ({
  ...jest.requireActual('../../../renderer/utils/logger'),
  reportWorkerError: jest.fn(),
}));

const worker = {
  postMessage: jest.fn(),
  terminate: jest.fn(),
  onmessage: undefined as
    ((event: MessageEvent<TSceneWorkerReply>) => void) | undefined,
  onerror: undefined as ((event: ErrorEvent) => void) | undefined,
};
const offscreen = { kind: 'offscreen' } as unknown as OffscreenCanvas;
const originalWorker = global.Worker;
// jsdom has no OffscreenCanvas; the page's side of the hand-over is all this
// file can see, and all it needs to.
const transfer = jest.fn(() => offscreen);
/**
 * The frames the page paints, run by hand so their order against the worker
 * ending is exact rather than whatever a real clock happens to give.
 */
let frames: FrameRequestCallback[] = [];
const paintFrame = () => {
  const due = frames;
  frames = [];
  due.forEach((callback) => callback(0));
};
let paints: jest.SpyInstance | undefined;
beforeEach(() => {
  jest.clearAllMocks();
  frames = [];
  paints = jest
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
  global.Worker = jest.fn(() => worker) as unknown as typeof Worker;
  Object.defineProperty(
    HTMLCanvasElement.prototype,
    'transferControlToOffscreen',
    {
      configurable: true,
      value: transfer,
    },
  );
});
afterEach(() => {
  paints?.mockRestore();
  global.Worker = originalWorker;
  delete (HTMLCanvasElement.prototype as Partial<HTMLCanvasElement>)
    .transferControlToOffscreen;
});
const packOf = (id: string, source = `// ${id}`) =>
  ({ id, params: [], source }) as unknown as IScenePack;
/** A load is sent once any compile of the same program in the window is done. */
const settle = async () => {
  for (let turn = 0; turn < 4; turn += 1) {
    await Promise.resolve();
  }
};
const reply = (data: TSceneWorkerReply) =>
  worker.onmessage?.({ data } as MessageEvent<TSceneWorkerReply>);
/** The box turn the newest draw sent was for. */
const lastTurn = () => {
  const draws = worker.postMessage.mock.calls
    .map(([request]) => request as { kind: string; turn?: number })
    .filter((request) => request.kind === 'draw');
  return draws[draws.length - 1]?.turn ?? 0;
};
/** The worker's answer, the newest frame on its canvas drawn for `turn`. */
const drawnFor = (turn: number) =>
  reply({
    kind: 'drawn',
    accent: 0,
    cost: { behind: 0 },
    skipped: false,
    shown: { frames: 1, atMs: 0, turn },
  });
const start = () => {
  const host = document.createElement('div');
  const client = createSceneWorkerClient(host, jest.fn(), jest.fn());
  return { host, client, canvas: host.querySelector('canvas') };
};

it('hands the worker a canvas of its own before anything else', () => {
  const { client, canvas } = start();
  expect(client).toBeDefined();
  expect(canvas).not.toBeNull();
  expect(transfer).toHaveBeenCalledTimes(1);
  expect(worker.postMessage).toHaveBeenNthCalledWith(
    1,
    { kind: 'attach', canvas: offscreen },
    [offscreen],
  );
});

it('loads in the worker and keeps one drawing in flight until it is committed', async () => {
  const { client } = start();
  const pack = packOf('scene');
  const loading = client?.load(pack, true);
  await settle();
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    kind: 'load',
    id: 1,
    pack,
    unwatched: true,
  });
  expect(client?.canDraw()).toBe(false);
  reply({ kind: 'loaded', id: 1, result: { kind: 'ready', rebuilt: true } });
  await expect(loading).resolves.toEqual({ kind: 'ready', rebuilt: true });
  expect(client?.canDraw()).toBe(true);
  const shown = jest.fn();
  client?.draw(
    {} as ISceneFrame,
    { width: 50, height: 50 },
    { width: 100, height: 100 },
    { fsr: true, fxaa: false },
    [0, 0, 1, 1],
    0,
    shown,
  );
  expect(worker.postMessage).toHaveBeenLastCalledWith({
    kind: 'draw',
    turn: 0,
    frame: {},
    width: 50,
    height: 50,
    output: { width: 100, height: 100 },
    finish: { fsr: true, fxaa: false },
    clip: [0, 0, 1, 1],
    paceMs: 0,
  });
  expect(client?.canDraw()).toBe(false);
  reply({
    kind: 'drawn',
    accent: 0.5,
    cost: { costMs: 1.5, behind: 1 },
    skipped: false,
  });
  expect(shown).toHaveBeenCalledWith({
    accent: 0.5,
    cost: { costMs: 1.5, behind: 1 },
    skipped: false,
  });
  expect(client?.canDraw()).toBe(true);
});

it('takes its canvas away before the worker goes, so the backdrop shows and never white', () => {
  const { host, client } = start();
  const shown = jest.fn();
  client?.draw(
    {} as ISceneFrame,
    { width: 100, height: 100 },
    { width: 100, height: 100 },
    { fsr: false, fxaa: false },
    [0, 0, 1, 1],
    0,
    shown,
  );
  client?.dispose();
  // The canvas leaves at once. The worker, and the picture it holds, only
  // once a frame without that canvas has been painted: freed in the same
  // moment, the screen still showed the canvas for a frame with nothing in
  // it — the whole stage white, on the monitor, 52ms after leaving a scene.
  expect(host.querySelector('canvas')).toBeNull();
  expect(worker.terminate).not.toHaveBeenCalled();
  paintFrame();
  expect(worker.terminate).not.toHaveBeenCalled();
  paintFrame();
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  // A reply already on its way when it was disposed reaches nobody.
  reply({ kind: 'drawn', accent: 0, cost: { behind: 0 }, skipped: false });
  expect(shown).not.toHaveBeenCalled();
});

// A hidden window paints no frame, and Windows shows the last one it painted
// again on restore: a canvas whose worker had been ended there came back
// solid white. So a scene let go while hidden is retired first (everything
// freed but its context) and ended only once the window is seen again and
// two frames without its canvas are painted (2026-11-17, 477702c4a).
it('retires it in a hidden page, and ends it two frames after the window is seen', () => {
  let hidden = true;
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
  try {
    const { client } = start();
    client?.dispose();
    expect(worker.postMessage).toHaveBeenLastCalledWith({ kind: 'retire' });
    expect(worker.terminate).not.toHaveBeenCalled();

    // Retired, and still unseen: no frame can paint, so nothing is waited on.
    reply({ kind: 'retired' });
    paintFrame();
    paintFrame();
    expect(worker.terminate).not.toHaveBeenCalled();

    // Seen again: two painted frames without the canvas, then it goes.
    hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
    paintFrame();
    expect(worker.terminate).not.toHaveBeenCalled();
    paintFrame();
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  } finally {
    delete (document as Partial<Document> & { hidden?: boolean }).hidden;
  }
});

it('hides the canvas while its context is lost and shows it once restored', () => {
  const recovered = jest.fn();
  const host = document.createElement('div');
  const client = createSceneWorkerClient(host, jest.fn(), recovered);
  const canvas = host.querySelector('canvas');
  reply({ kind: 'lost', fatal: false, blamed: false });
  expect(canvas?.style.visibility).toBe('hidden');
  expect(client?.canDraw()).toBe(false);
  reply({ kind: 'restored' });
  expect(canvas?.style.visibility).toBe('');
  expect(recovered).toHaveBeenCalledTimes(1);
  expect(client?.canDraw()).toBe(true);
});

it('names a fatal loss after its own long frame a reset, and any other a loss', () => {
  // Sleep and a driver update lose every context too, so only a loss right
  // after the scene held the GPU is reported as the scene's own fault.
  const unblamed = jest.fn();
  createSceneWorkerClient(document.createElement('div'), unblamed, jest.fn());
  reply({ kind: 'lost', fatal: false, blamed: false });
  expect(unblamed).not.toHaveBeenCalled();
  reply({ kind: 'lost', fatal: true, blamed: false });
  expect(unblamed).toHaveBeenCalledWith('context-lost');

  const blamed = jest.fn();
  createSceneWorkerClient(document.createElement('div'), blamed, jest.fn());
  reply({ kind: 'lost', fatal: true, blamed: true });
  expect(blamed).toHaveBeenCalledWith('gpu-reset');
  expect(blamed).not.toHaveBeenCalledWith('context-lost');
});

it('settles pending loads and stops drawing after a worker failure', async () => {
  const failed = jest.fn();
  const host = document.createElement('div');
  const client = createSceneWorkerClient(host, failed, jest.fn());
  const loading = client?.load(packOf('scene'), true);
  await settle();
  worker.onerror?.({ message: 'driver failed' } as ErrorEvent);
  await expect(loading).resolves.toEqual({ kind: 'cancelled' });
  expect(client?.canDraw()).toBe(false);
  expect(failed).toHaveBeenCalledWith('unavailable', 'driver failed');
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  expect(host.querySelector('canvas')).toBeNull();
});

it('reports what the worker could not handle with its stack, and fails saying where', () => {
  const failed = jest.fn();
  const host = document.createElement('div');
  createSceneWorkerClient(host, failed, jest.fn());
  const script = 'file:///C:/Users/ana/app/renderer/scene-renderer.js';
  const stack = `TypeError: x is undefined\n    at draw (${script}:1:812)`;
  reply({
    kind: 'worker-uncaught',
    error: {
      name: 'TypeError',
      message: 'x is undefined',
      stack,
      filename: script,
      lineno: 1,
      colno: 812,
      rejection: false,
    },
  });
  expect(reportWorkerError).toHaveBeenCalledTimes(1);
  const [name, error, how] = (reportWorkerError as jest.Mock).mock.calls[0];
  expect(name).toBe('scene');
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).stack).toBe(stack);
  expect(how).toBe('error');
  // Relaying is not failing: the browser's own event still ends the scene.
  expect(failed).not.toHaveBeenCalled();
  const preventDefault = jest.fn();
  worker.onerror?.({
    message: 'Uncaught TypeError: x is undefined',
    filename: script,
    lineno: 1,
    colno: 812,
    preventDefault,
  } as unknown as ErrorEvent);
  expect(preventDefault).toHaveBeenCalledTimes(1);
  expect(failed).toHaveBeenCalledWith(
    'unavailable',
    'Uncaught TypeError: x is undefined (scene-renderer.js:1:812)',
  );
  expect(reportWorkerError).toHaveBeenCalledTimes(1);
});

it('reports a frame that threw with the worker’s stack', () => {
  const failed = jest.fn();
  createSceneWorkerClient(document.createElement('div'), failed, jest.fn());
  reply({
    kind: 'error',
    log: 'Error: no program',
    error: {
      name: 'Error',
      message: 'no program',
      stack: 'Error: no program\n    at draw (scene-renderer.js:1:5)',
      rejection: false,
    },
  });
  expect(reportWorkerError).toHaveBeenCalledWith(
    'scene',
    expect.any(Error),
    'error',
  );
  expect(failed).toHaveBeenCalledWith('unavailable', 'Error: no program');
});

it('declines to start where a canvas cannot be handed to a worker', () => {
  delete (HTMLCanvasElement.prototype as Partial<HTMLCanvasElement>)
    .transferControlToOffscreen;
  const host = document.createElement('div');
  expect(createSceneWorkerClient(host, jest.fn(), jest.fn())).toBeUndefined();
  expect(global.Worker).not.toHaveBeenCalled();
  expect(host.children).toHaveLength(0);
});

it('lets a load still linking finish before its worker goes', async () => {
  const { host, client } = start();
  const loading = client?.load(packOf('alpine'), true);
  await settle();
  client?.dispose();
  await expect(loading).resolves.toEqual({ kind: 'cancelled' });
  // Ended mid-link, the worker's context would stall every scene's GPU work
  // for the rest of the compile.
  expect(worker.postMessage).toHaveBeenLastCalledWith({ kind: 'retire' });
  expect(worker.terminate).not.toHaveBeenCalled();
  expect(host.querySelector('canvas')).toBeNull();
  reply({ kind: 'retired' });
  // A link that finished within a frame of the canvas going is still let
  // go only after that frame is painted.
  paintFrame();
  paintFrame();
  expect(worker.terminate).toHaveBeenCalledTimes(1);
});

it('does not wait on a link when nothing it was sent is still linking', async () => {
  const { client } = start();
  const loading = client?.load(packOf('aurora'), true);
  await settle();
  reply({ kind: 'loaded', id: 1, result: { kind: 'ready', rebuilt: true } });
  await loading;
  client?.dispose();
  paintFrame();
  paintFrame();
  expect(worker.terminate).toHaveBeenCalledTimes(1);
  expect(worker.postMessage).not.toHaveBeenCalledWith({ kind: 'retire' });
});

it('sends a second compile of the same program only once the first has linked', async () => {
  // Two contexts in the window, each with a worker of its own.
  const made: (typeof worker)[] = [];
  global.Worker = jest.fn(() => {
    const next = {
      postMessage: jest.fn(),
      terminate: jest.fn(),
      onmessage: undefined as typeof worker.onmessage,
      onerror: undefined as typeof worker.onerror,
    };
    made.push(next);
    return next;
  }) as unknown as typeof Worker;
  const first = createSceneWorkerClient(
    document.createElement('div'),
    jest.fn(),
    jest.fn(),
  );
  const second = createSceneWorkerClient(
    document.createElement('div'),
    jest.fn(),
    jest.fn(),
  );
  const loadsSentBy = (index: number) =>
    made[index].postMessage.mock.calls.filter(
      ([request]) => (request as { kind: string }).kind === 'load',
    );

  const firstLoad = first?.load(packOf('bloom', 'same source'), true);
  await settle();
  const secondLoad = second?.load(packOf('bloom', 'same source'), false);
  await settle();
  expect(loadsSentBy(0)).toHaveLength(1);
  expect(loadsSentBy(1)).toHaveLength(0);

  made[0].onmessage?.({
    data: { kind: 'loaded', id: 1, result: { kind: 'ready', rebuilt: true } },
  } as MessageEvent<TSceneWorkerReply>);
  await expect(firstLoad).resolves.toEqual({ kind: 'ready', rebuilt: true });
  await settle();
  expect(loadsSentBy(1)).toHaveLength(1);

  made[1].onmessage?.({
    data: { kind: 'loaded', id: 1, result: { kind: 'ready', rebuilt: false } },
  } as MessageEvent<TSceneWorkerReply>);
  await expect(secondLoad).resolves.toEqual({ kind: 'ready', rebuilt: false });
  first?.dispose();
  second?.dispose();
});

/**
 * A scene on a layer of the window is held off the screen while the graph
 * framing it is on its way out of full screen (`graphArrival.ts`), and comes
 * back only on a frame drawn once it is let go — never on a frame drawn for a
 * layout in between (Ivan, 2026-09-26: "the scene itself kind of compresses
 * when exiting full screen").
 */
it('keeps a held picture off the screen until a frame drawn after it is let go', () => {
  const { client, canvas } = start();
  const drawOnce = () => {
    client?.draw(
      {} as ISceneFrame,
      { width: 100, height: 100 },
      { width: 100, height: 100 },
      { fsr: false, fxaa: false },
      [0, 0, 1, 1],
      0,
      jest.fn(),
    );
  };
  // The worker draws each frame as it is answered here.
  const drawn = () => drawnFor(lastTurn());
  // The control: a frame drawn with nothing held leaves the picture shown.
  drawOnce();
  drawn();
  expect(canvas?.style.opacity).not.toBe('0');

  client?.holdPicture(true);
  expect(canvas?.style.opacity).toBe('0');
  drawOnce();
  drawn();
  expect(canvas?.style.opacity).toBe('0');

  // Let go with a frame already on its way: that frame was drawn for the
  // layout the hold was for, so it does not bring the picture back.
  drawOnce();
  client?.holdPicture(false);
  drawn();
  expect(canvas?.style.opacity).toBe('0');
  drawOnce();
  drawn();
  expect(canvas?.style.opacity).toBe('1');
});

/**
 * A scene's first picture fades in over a quarter second. One that takes over
 * a picture already on screen — a graph look, which the page has been drawing
 * and hands over on the engine's first frame of it — comes in whole: faded
 * in, the look sank to nothing at every change of look and climbed back
 * (Ivan, 2026-09-28: "still doing the flashing when switching viz"). The
 * fade is the control.
 */
it.each([
  ['fade', 'opacity 250ms ease-out'],
  ['at-once', 'none'],
] as const)(
  'brings the first picture in as its arrival says: %s',
  (arrival, transition) => {
    const measured: ResizeObserverCallback[] = [];
    const inert = globalThis.ResizeObserver;
    globalThis.ResizeObserver = jest.fn((callback: ResizeObserverCallback) => {
      measured.push(callback);
      return {
        observe: jest.fn(),
        unobserve: jest.fn(),
        disconnect: jest.fn(),
      };
    }) as unknown as typeof ResizeObserver;
    try {
      const host = document.createElement('div');
      const client = createSceneWorkerClient(
        host,
        jest.fn(),
        jest.fn(),
        arrival,
      );
      const canvas = host.querySelector('canvas');
      // Its box measured: nothing shows until a frame is drawn for it.
      measured.forEach((callback) => callback([], {} as ResizeObserver));
      expect(canvas?.style.opacity).toBe('0');
      client?.draw(
        {} as ISceneFrame,
        { width: 100, height: 100 },
        { width: 100, height: 100 },
        { fsr: false, fxaa: false },
        [0, 0, 1, 1],
        0,
        jest.fn(),
      );
      drawnFor(lastTurn());
      expect(canvas?.style.opacity).toBe('1');
      expect(canvas?.style.transition).toBe(transition);
      client?.dispose();
    } finally {
      globalThis.ResizeObserver = inert;
    }
  },
);

/**
 * See through on the EQ page leaving 0 runs the column's layer on under the
 * bands' card: the canvas's box grows taller, the width the same. The worker
 * answers a frame at once and draws it on its own next animation frame, and
 * the picture used to be put back to filling its box on that answer — the
 * old, shorter picture stretched over the taller box until the worker caught
 * up, "for a second" while it paced or the GPU was busy (Ivan, 2026-11-25:
 * "the scene kind of stretches out for a second"). Now the picture keeps its
 * own size until a frame drawn for the new box is on the canvas.
 */
describe('a box that changes under a picture already shown', () => {
  const box = (width: number, height: number) =>
    [{ contentRect: { width, height } }] as unknown as ResizeObserverEntry[];
  let measured: ResizeObserverCallback[] = [];
  const inert = globalThis.ResizeObserver;
  beforeEach(() => {
    measured = [];
    globalThis.ResizeObserver = jest.fn((callback: ResizeObserverCallback) => {
      measured.push(callback);
      return {
        observe: jest.fn(),
        unobserve: jest.fn(),
        disconnect: jest.fn(),
      };
    }) as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    globalThis.ResizeObserver = inert;
  });
  const resize = (width: number, height: number) =>
    measured.forEach((callback) =>
      callback(box(width, height), {} as ResizeObserver),
    );
  /** A client whose first picture, for an 800x300 box, is on the canvas. */
  const shown = () => {
    const host = document.createElement('div');
    const client = createSceneWorkerClient(host, jest.fn(), jest.fn());
    const canvas = host.querySelector('canvas');
    const draw = () =>
      client?.draw(
        {} as ISceneFrame,
        { width: 10, height: 10 },
        { width: 10, height: 10 },
        { fsr: false, fxaa: false },
        [0, 0, 1, 1],
        0,
        jest.fn(),
      );
    const settles = jest.fn();
    host.addEventListener(SCENE_SETTLED_EVENT, settles);
    resize(800, 300);
    draw();
    drawnFor(lastTurn());
    expect(canvas?.style.opacity).toBe('1');
    expect(canvas?.style.objectFit).toBe('');
    settles.mockClear();
    return { client, canvas, draw, settles };
  };

  it('keeps the picture at its own size until a frame for the new box is on the canvas', () => {
    const { client, canvas, draw, settles } = shown();
    const before = lastTurn();
    resize(800, 700);
    // At its own size, from the top: the strip at the foot stays empty.
    expect(canvas?.style.objectFit).toBe('contain');
    expect(canvas?.style.objectPosition).toBe('50% 0');
    draw();
    expect(lastTurn()).not.toBe(before);
    // Answered, nothing new drawn yet: the canvas still holds the 300-row
    // picture, so it is not let fill — stretch — the 700-row box.
    drawnFor(before);
    expect(canvas?.style.objectFit).toBe('contain');
    expect(settles).not.toHaveBeenCalled();
    // The frame for the new box reaches the canvas: it fills it, and the
    // layer waiting to reveal the strip under the card is told.
    draw();
    drawnFor(lastTurn());
    expect(canvas?.style.objectFit).toBe('');
    expect(canvas?.style.objectPosition).toBe('');
    expect(settles).toHaveBeenCalledTimes(1);
    client?.dispose();
  });

  it('cuts a picture off at the foot, unscaled, while the box gets shorter', () => {
    const { client, canvas } = shown();
    resize(800, 120);
    expect(canvas?.style.objectFit).toBe('cover');
    expect(canvas?.style.objectPosition).toBe('50% 0');
    client?.dispose();
  });

  it('covers the box from the centre when the width moves too, as before', () => {
    const { client, canvas } = shown();
    resize(1200, 700);
    expect(canvas?.style.objectFit).toBe('cover');
    expect(canvas?.style.objectPosition).toBe('');
    client?.dispose();
  });

  it('scales nothing while a frame for a box between may still land', () => {
    const { client, canvas, draw } = shown();
    // Grows to 700, a frame goes out for it, then back to 500 before any
    // frame for 700 reached the canvas: 300 and 700 may both be there, and
    // no single fit shows both unscaled, so it covers as before.
    resize(800, 700);
    draw();
    resize(800, 500);
    expect(canvas?.style.objectFit).toBe('cover');
    expect(canvas?.style.objectPosition).toBe('');
    client?.dispose();
  });
});

it('tells the worker what glass stands over the picture, until it is let go', () => {
  const { client } = start();
  const panes = [{ rect: [0, 0.5, 1, 1] as const, blur: 0.03, saturate: 1.15 }];
  client?.frost(panes);
  expect(worker.postMessage).toHaveBeenLastCalledWith({ kind: 'frost', panes });
  client?.dispose();
  worker.postMessage.mockClear();
  client?.frost([]);
  expect(worker.postMessage).not.toHaveBeenCalled();
});
