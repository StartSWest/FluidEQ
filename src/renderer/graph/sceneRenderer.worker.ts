import type { IScenePack } from 'common/scenePacks';
import { createPaceSchedule, displayTickMs } from '../utils/framePace';
import type { ISceneCostReading } from './sceneHealth';
import { decodeSceneArtwork } from './sceneArtwork';
import { linksSettled } from './sceneCompile';
import { markSceneStep, timeSceneStep } from './sceneLoadMarks';
import {
  compileScene,
  createSceneContext,
  type ISceneFrame,
  type ISceneProgram,
} from './sceneGl';
import {
  createSceneGpuClock,
  SCENE_FRAMES_IN_FLIGHT,
  type ISceneGpuClock,
} from './sceneGpuClock';
import { BLAMED_FRAME_MS } from './sceneDrawWatch';
import { carriedOn } from './sceneFrameCarry';
import { hearSound, type IOwnHearing } from './listening/ownHearing';
import { createSceneAnswer, type ISceneAnswer } from './sceneAnswer';
import { canvasPlan, scissorBox } from './sceneCanvasPlan';
import { createSceneDrawClock } from './sceneDrawClock';
import { createScenePost, needsPresent, type IScenePost } from './scenePost';
import sameSceneProgramInputs from './sceneProgramInputs';
import { createSceneLossLedger } from './sceneLosses';
import { createSceneFrosting } from './sceneFrost';
import {
  createSceneHearing,
  soundOf,
  type ISceneHearing,
} from './sceneHearing';
import { createSceneProbing } from './sceneProbe';
import type {
  ISceneEar,
  TSceneBuildResult,
  TSceneWorkerReply,
  TSceneWorkerRequest,
} from './sceneWorkerMessages';
import {
  relayUncaughtErrors,
  workerErrorOf,
  type IWorkerScope,
} from './workerErrors';

const scope = globalThis as unknown as {
  onmessage: (event: MessageEvent<TSceneWorkerRequest>) => void;
  postMessage(reply: TSceneWorkerReply, transfer?: Transferable[]): void;
  requestAnimationFrame(callback: (now: number) => void): number;
  cancelAnimationFrame(handle: number): void;
};
// What this worker cannot handle reaches the page with its stack, the 3D
// world's engine included (`workerErrors.ts`).
relayUncaughtErrors(globalThis as unknown as IWorkerScope);

type TDrawRequest = Extract<TSceneWorkerRequest, { kind: 'draw' }>;

// Driver compilation, texture uploads and first-use shader specialization can
// all stall. None may share the event loop that handles Studio's controls.
//
// The canvas is the page's own, handed over by `attach` before anything else.
// Drawn here, a frame goes to the compositor when the task that drew it ends,
// without waiting for the page: rendered to a bitmap and posted back instead,
// it waited for the page to take the message and then for the page's next
// frame — 7 ms at the median on a quiet graph, 15 ms beside Studio, and every
// stall of the page on top — before any of it was on screen.
//
// Nothing here waits for the GPU either. Each frame is timed by the GPU's own
// clock and fenced (`sceneGpuClock.ts`), and the next is submitted while the
// last is still being drawn — two in flight, never three. Reading a pixel back
// after every frame, which is what this did, made the GPU and this thread
// take turns, and at a display's own rate the turn-taking alone was most of
// the interval.
let canvas: OffscreenCanvas | undefined;
let gl: WebGL2RenderingContext | null = null;
let program: ISceneProgram | undefined;
let clock: ISceneGpuClock | undefined;
/**
 * The finishing chain (`scenePost.ts`), made the first time a frame needs
 * finishing; `null` once the GPU has refused it, and the picture is then
 * drawn straight onto a canvas of its own size, which the compositor
 * stretches as every version before this did.
 */
let post: IScenePost | null | undefined;
let pack: IScenePack | null = null;
/**
 * Another member's scene, which nobody here has watched: only who a GPU reset
 * is blamed on (`sceneLosses.ts`). Every scene's frame reaches the canvas
 * the same way; a member's used to go through the brightness limiter, which
 * blended frames on any fast change of brightness over an area and smeared a
 * camera turn into a blur (Ivan, 2026-11-11).
 */
let unwatched = false;
let generation = 0;
/** Every context loss so far: a load tells by it that one happened under it. */
let losses = 0;
/** Whether the scene may still come back from its losses (`sceneLosses.ts`). */
const ledger = createSceneLossLedger();
let compilation: AbortController | undefined;
/** Loads still running: ending the worker waits for every one of them. */
const running = new Set<Promise<TSceneBuildResult>>();
/** How long the last finished frame took the GPU, by its own clock. */
let lastCostMs = 0;
/**
 * The source of a scene a lost context was blamed on (`BLAMED_FRAME_MS`).
 * By source, because the canvas is handed the next scene when the look
 * changes, and a loss blamed on one must not follow the next.
 */
let blamedSource: string | undefined;
/** How bright the picture is behind the words on it, while asked (`sceneProbe.ts`). */
const probing = createSceneProbing((id, luminances) =>
  scope.postMessage({ kind: 'probed', id, luminances }),
);
/** The glass the page stands over the picture (`sceneFrost.ts`). */
const frosting = createSceneFrosting();

// The worker's own animation frames are the only thing that draws. The
// page's frames are the model: each brings the newest sound and sizes, and
// the worker draws from the latest one on every beat of the display, at the
// pace the listener chose.
//
// Not drawn the moment they arrive, which they used to be. A page frame
// arrives at any point between two refreshes and is shown at the next one,
// but the scene's clock moved on by the time since the previous DRAW, so
// the picture at each refresh stood wherever the page's thread had happened
// to get round to it: measured in the running window at 65 to 72 page frames
// a second on a 100 Hz display, refreshes showed steps of 14, 0, 13, 5 and
// 14 ms of scene time in a row — a repeat, a jump, a half step — and a fast
// spin was seen as a ghost of itself. Drawn on the display's own beat, every
// refresh gets a picture and each step is one refresh long. The cost is that
// the sound reaches the picture up to one refresh later than it did, half a
// refresh on average: five milliseconds at 100 Hz, far inside what anyone
// can hear against a picture.
//
// It also covers the page's thread being busy at all — a menu opening, a
// panel re-rendering, a Library scan — which used to freeze the scene for
// exactly as long: measured in a test page stalling its thread for 60 ms
// every quarter second, the page-driven loop showed eleven hitches in three
// seconds and a worker pacing itself none.
/** The page's last frame: what every frame drawn here is made of. */
let latest: TDrawRequest | undefined;
/** When the page's newest frame arrived, on this worker's clock. */
let latestAt = 0;

/** The clock the scene is drawn on (`sceneDrawClock.ts`). */
const sceneClock = createSceneDrawClock();
/** The clock's newest reading with a cost in it, and its newest count in hand. */
let lastReading: ISceneCostReading = { behind: 0 };
/** The worker's animation frames, running between a `draw` and an `idle`. */
let pacingFrame: number | undefined;
/** The last two of the worker's own animation frames: the display's beat. */
let lastTickAt: number | undefined;
let tickMs = 1000 / 60;
/**
 * Every frame this worker has put on the canvas, and when the newest was, on
 * its own clock: the rate the picture really changes at. The page's frames
 * are only how often it hands the music over, one message in flight — a
 * Studio window busy for three refreshes read 80 a second on a 240 Hz panel
 * while the picture was drawn on every refresh (Ivan, 2026-10-18).
 */
let shownFrames = 0;
let shownAt = 0;
/**
 * The page's box turn the newest frame on the canvas was drawn for. The page
 * is answered before a frame is drawn, so this, not the answer, is what says
 * a frame for a new box has reached the canvas (`sceneCanvasHold.ts`).
 */
let shownTurn = 0;
/** A program just built has not drawn yet (`markSceneStep`'s `first-draw`). */
let firstDrawPending = false;

const load = async (
  next: IScenePack,
  nextUnwatched: boolean,
): Promise<TSceneBuildResult> => {
  generation += 1;
  compilation?.abort();
  const controller = new AbortController();
  compilation = controller;
  const mine = generation;
  const startedWithLosses = losses;
  // No context from the attach: asked for again here, once per load. A
  // canvas handed over while the GPU process was going down got none —
  // measured with a real GPU process crash under a scene's first build —
  // and the look was then reported unavailable and put off for the session,
  // though asked a moment later the GPU gives one at once. Still none, and
  // the look is drawn on the page as before.
  if (!gl && canvas) {
    gl = createSceneContext(canvas);
  }
  if (!gl || ledger.spent()) {
    return { kind: 'unavailable' };
  }
  if (gl.isContextLost()) {
    return { kind: 'lost' };
  }
  if (program && sameSceneProgramInputs(pack, next)) {
    pack = next;
    unwatched = nextUnwatched;
    return { kind: 'ready', rebuilt: false };
  }
  // The last scene's slowest frame is not this one's to answer for.
  lastCostMs = 0;
  // Decoded beside the compile, not ahead of it: the build starts its link
  // at once and waits for the picture only where it needs it
  // (`TSceneArtworkArrival`). Its own failure is read by the build; this
  // branch only keeps a picture the build never waited for from being a
  // rejection nobody heard.
  const decoding = timeSceneStep('artwork-decode', () =>
    decodeSceneArtwork(next),
  );
  decoding.catch(() => undefined);
  try {
    const context = gl;
    const result = await timeSceneStep('compile', () =>
      compileScene(context, next, decoding, controller.signal),
    );
    if (
      mine !== generation ||
      gl.isContextLost() ||
      losses !== startedWithLosses
    ) {
      if (result.ok) {
        result.program.dispose();
      }
      return {
        kind:
          gl.isContextLost() || losses !== startedWithLosses
            ? 'lost'
            : 'cancelled',
      };
    }
    if (!result.ok) {
      return { kind: 'compile', log: result.log };
    }
    program?.dispose();
    program = result.program;
    firstDrawPending = true;
    // A different scene starts from the beginning of its clock, as the page's
    // own bookkeeping does; a new version of the same one carries on.
    if (pack?.id !== next.id) {
      sceneClock.restart();
    }
    pack = next;
    unwatched = nextUnwatched;
    return {
      kind: 'ready',
      rebuilt: true,
      ...(result.world ? { world: result.world } : {}),
    };
  } catch (error) {
    // Lost under the load: the page loads it again once this worker says
    // the context is back (`restored`), whatever was built before.
    if (gl.isContextLost() || losses !== startedWithLosses) {
      return { kind: 'lost' };
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { kind: 'cancelled' };
    }
    if (error instanceof DOMException && error.name === 'NotSupportedError') {
      return { kind: 'unavailable' };
    }
    return { kind: 'compile', log: String(error) };
  } finally {
    // The build has its textures, or has failed: the picture goes, now or
    // whenever a decode the build did not wait for arrives.
    decoding.then(
      (artwork) => artwork?.close(),
      () => undefined,
    );
  }
};

const track = (build: Promise<TSceneBuildResult>) => {
  running.add(build);
  build.finally(() => running.delete(build)).catch(() => undefined);
  return build;
};

const freeFrameResources = () => {
  clock?.dispose();
  clock = undefined;
  post?.dispose();
  post = undefined;
  probing.dispose();
  frosting.dispose();
};

/**
 * Nothing is drawn until the page's next frame, which is drawn at once: the
 * page stops sending frames when the scene is out of sight, and a scene
 * coming back should not wait a refresh for its first picture.
 */
const stopPacing = () => {
  if (pacingFrame !== undefined) {
    scope.cancelAnimationFrame(pacingFrame);
    pacingFrame = undefined;
  }
  lastTickAt = undefined;
  latest = undefined;
  sceneClock.pause();
};

/**
 * Gives up whatever is loading and frees everything, and only then says the
 * worker may be ended. Ended mid-link instead, its context took the link down
 * with it on the GPU process's main thread, which served every other scene
 * in the window, and froze them all until the compile finished
 * (`sceneCompile.ts`).
 */
const retire = async () => {
  stopPacing();
  generation += 1;
  compilation?.abort();
  await Promise.all(running);
  await linksSettled();
  program?.dispose();
  program = undefined;
  freeFrameResources();
  scope.postMessage({ kind: 'retired' });
};

/**
 * THE WINDOW PUT AWAY, AND THE SCENE'S HOLD ON THE GRAPHICS CARD WITH IT.
 *
 * `idle` gives back what the next frame makes again, and keeps the program,
 * with its textures and a world's models: a window only covered is back with
 * a click. Minimised or in the tray is for hours, and all of that stayed on
 * the card for nobody (Ivan, 2026-12-27: "when setting a plus scene and
 * minimising it needs to release that graphics memory too"). So it goes: 770
 * of the 870 MB a page put on the card were Windows' again within six
 * seconds of being let go of, with the thread, its context and its canvas
 * all kept.
 *
 * Kept, because they are the picture: a window comes back on the last frame
 * its page painted, and a canvas whose context has gone is a white hole in it
 * (`docs/rules/ui-work.md`, "What nobody sees"). The scene is built again as
 * the window comes back, from what the card keeps compiled, and takes over
 * from that picture where it left off: its clock stood still.
 */
let isPutAway = false;

const letGoOfCard = async () => {
  // A build under way ends first: it has the program that would be let go.
  await Promise.all(running);
  if (!isPutAway) {
    return;
  }
  program?.dispose();
  program = undefined;
  freeFrameResources();
  // Said to the driver now: with nothing more to draw, it would be told with
  // the next frame, which is the one that comes when the window is back.
  gl?.flush();
};

const putAway = () => {
  isPutAway = true;
  stopPacing();
  letGoOfCard().catch((error) => {
    scope.postMessage({
      kind: 'error',
      log: String(error),
      error: workerErrorOf(error),
    });
  });
};

const comeBack = () => {
  if (!isPutAway) {
    return;
  }
  isPutAway = false;
  // Nothing was let go of, or there is nothing to build it from or on: a
  // context lost meanwhile brings its own restore.
  if (program || !pack || !gl || gl.isContextLost()) {
    return;
  }
  track(load(pack, unwatched)).then((result) => {
    if (result.kind === 'compile' || result.kind === 'unavailable') {
      scope.postMessage({
        kind: 'error',
        log: 'The scene could not be built again as the window came back.',
      });
    }
    return undefined;
  });
};

const attach = (target: OffscreenCanvas) => {
  canvas = target;
  gl = createSceneContext(target);
  target.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stopPacing();
    generation += 1;
    compilation?.abort();
    program = undefined;
    // A scene nobody has watched (another member's) that just held the GPU for half a
    // second does not get the restore: reloaded, it drew the same frame and
    // reset the driver a second time, for every program on the machine. Any
    // other loss — sleep, a driver update, another page's crash — is not the
    // scene's, and the scene comes back from it, every time it draws again.
    //
    // Its frame is the one still on the GPU when the context went, or the
    // last one the clock finished timing: either past the blamed length.
    const inFlightMs = clock?.oldestInFlightMs(performance.now()) ?? 0;
    const blamed = lastCostMs > BLAMED_FRAME_MS || inFlightMs > BLAMED_FRAME_MS;
    // The context's objects went with it; the JavaScript side is let go too.
    clock = undefined;
    post = undefined;
    probing.lost();
    frosting.lost();
    if (blamed && pack) {
      blamedSource = pack.source;
    }
    losses += 1;
    const fatal = ledger.lost({
      heavy: unwatched && blamed,
      scenesOwn: pack !== null && blamedSource === pack.source,
    });
    scope.postMessage({
      kind: 'lost',
      fatal,
      // Whether this frame's own scene is why the context was lost, which the
      // client reports as a `gpu-reset` rather than a plain `context-lost`.
      blamed: pack !== null && blamedSource === pack.source,
    });
  });
  target.addEventListener('webglcontextrestored', () => {
    if (ledger.spent()) {
      return;
    }
    // Lost under the first load, nothing had been built: the page is told
    // the context is back and loads its scene again. It used to be told
    // nothing, and waited for good on a context that had come back.
    //
    // Said only once every load the loss cut short has answered, so the page
    // hears which build was lost before it hears that it may build again.
    const answered = Promise.allSettled(running);
    if (!pack) {
      answered.then(() => {
        ledger.restored();
        scope.postMessage({ kind: 'restored' });
        return undefined;
      });
      return;
    }
    track(load(pack, unwatched)).then(async (result) => {
      if (result.kind === 'ready') {
        await answered;
        ledger.restored();
        scope.postMessage({ kind: 'restored' });
        if (isPutAway) {
          await letGoOfCard();
        }
        // Lost again while it was being built is no failure: that loss
        // brings its own restore, or the ledger's verdict that it is over.
      } else if (result.kind !== 'cancelled' && result.kind !== 'lost') {
        scope.postMessage({
          kind: 'error',
          log: 'Scene context recovery failed.',
        });
      }
      return undefined;
    });
  });
};

/**
 * Draws one frame from `request` on the worker's own clock and says what it
 * cost. `now` is when it is drawn: the arrival of the page's frame, or the
 * worker's own animation frame.
 */
const render = (request: TDrawRequest, now: number): TSceneWorkerReply => {
  if (!canvas || !gl || !program || gl.isContextLost()) {
    return {
      kind: 'drawn',
      accent: 0,
      cost: { behind: 0 },
      skipped: true,
      unbuilt: true,
    };
  }
  const { width, height, clip, output, finish } = request;
  clock ??= createSceneGpuClock(gl);
  const cost = clock.poll(now);
  if (cost.costMs !== undefined) {
    lastCostMs = cost.costMs;
    lastReading = cost;
  } else {
    lastReading = { ...lastReading, behind: cost.behind };
  }
  // The pipeline is full: a third frame would only wait behind the other
  // two, and the picture would lag the music by that much. On a driver with
  // a clock, only while the GPU is in fact slower than the display: fences
  // are seen signalled a frame or two late in the running window, and read
  // on their own they dropped one frame in ten of a scene costing 0.14 ms.
  const slower = cost.costMs === undefined || lastCostMs > tickMs;
  if (cost.behind >= SCENE_FRAMES_IN_FLIGHT && slower) {
    return {
      kind: 'drawn',
      accent: program.musicAccent(),
      cost,
      skipped: true,
    };
  }

  const frame: ISceneFrame = carriedOn(
    { ...request.frame, ...sceneClock.advance(now, request.frame.deltaMs) },
    now - latestAt,
  );

  // A GPU that refuses the finishing chain draws straight onto a canvas of
  // the drawn size.
  const plan = canvasPlan(width, height, output, finish);
  if (needsPresent(plan) && post === undefined) {
    post = createScenePost(gl);
  }
  const finishing = needsPresent(plan) && post !== null && post !== undefined;
  const shown = finishing
    ? { width: plan.canvasWidth, height: plan.canvasHeight }
    : { width, height };
  if (canvas.width !== shown.width || canvas.height !== shown.height) {
    canvas.width = shown.width;
    canvas.height = shown.height;
  }

  const drawStartedAt = performance.now();
  clock.begin();
  gl.enable(gl.SCISSOR_TEST);
  gl.scissor(...scissorBox(clip, width, height));
  gl.bindFramebuffer(
    gl.FRAMEBUFFER,
    finishing && post ? post.input(width, height) : null,
  );
  program.draw(frame, width, height);
  if (finishing && post) {
    clock.mark();
    post.present({
      ...plan,
      scissor: scissorBox(clip, shown.width, shown.height),
    });
  }
  probing.drew(gl, shown.width, shown.height);
  frosting.drew(gl, shown.width, shown.height);
  clock.end();
  if (firstDrawPending) {
    // The new program's first frame: what the driver still does on first
    // use, and the artwork's upload, land here.
    firstDrawPending = false;
    markSceneStep('first-draw', drawStartedAt);
  }
  shownFrames += 1;
  ledger.drew();
  shownAt = now;
  shownTurn = request.turn;
  // No hand-off: the frame is committed when this task returns.
  return {
    kind: 'drawn',
    accent: program.musicAccent(),
    cost,
    skipped: false,
    shown: { frames: shownFrames, atMs: shownAt, turn: shownTurn },
  };
};

/**
 * The listener's frame rate, kept on the display's own frames: the page's
 * loop keeps the same schedule (`useSmoothFrames.ts`), so "60 a second" is
 * sixty frames on the canvas on any display (`createPaceSchedule`).
 */
const paceSchedule = createPaceSchedule();

/**
 * Draws `request` at `now`; a frame that reached the canvas takes its slot
 * in the listener's rate, and one the GPU made wait is tried again on the
 * display's next frame.
 */
const drawPaced = (request: TDrawRequest, now: number): TSceneWorkerReply => {
  const reply = render(request, now);
  if (reply.kind === 'drawn' && !reply.skipped) {
    paceSchedule.drawn(now, request.paceMs);
  }
  return reply;
};

/**
 * One of the worker's own animation frames: the display's beat, on which
 * every frame is drawn from the page's latest, at the listener's pace. `now`
 * is the frame's own timestamp, so the scene's clock steps by whole
 * refreshes. Nobody is told: the page's next frame is answered with the
 * clock's newest reading, which is this frame's.
 */
const tick = (now: number) => {
  pacingFrame = scope.requestAnimationFrame(tick);
  tickMs = displayTickMs(now, lastTickAt, tickMs);
  lastTickAt = now;
  if (latest === undefined) {
    return;
  }
  // Nothing drawn since a pause or a new scene: this frame is drawn, and the
  // listener's rate is kept from it.
  if (sceneClock.drawnAt() === undefined) {
    paceSchedule.restart();
  }
  if (!paceSchedule.isDue(now, latest.paceMs, tickMs)) {
    return;
  }
  drawPaced(latest, now);
};

/**
 * The page's frame: the model the worker draws from on its next animation
 * frame, answered with the clock's newest reading. Drawn at once only when
 * nothing has been drawn yet — the scene's first picture, or its first after
 * being out of sight — so that one is not a refresh late.
 */
/**
 * The look's texture as last sent (`IEngineLookTexture`): the page sends its
 * pixels once per key, so each frame that names the key alone is given them
 * back here. Kept across a lost context, which builds the look's GL again
 * and uploads from this.
 */
let keptTexture: { key: string; bitmap: ImageBitmap } | undefined;

const keepTexture = (request: TDrawRequest): void => {
  const texture = request.frame.look?.texture;
  if (!texture) {
    return;
  }
  if (texture.bitmap) {
    if (keptTexture && keptTexture.bitmap !== texture.bitmap) {
      keptTexture.bitmap.close();
    }
    keptTexture = { key: texture.key, bitmap: texture.bitmap };
  } else if (keptTexture?.key === texture.key) {
    texture.bitmap = keptTexture.bitmap;
  }
};

/** The sound heard here, while the page may be held (`soundLine.ts`). */
let hearing: IOwnHearing | undefined;

const deafen = () => {
  hearing?.stop();
  hearing = undefined;
};

/**
 * The page's last frame goes on with the music as it is heard here: all a
 * frame says of the sound, and nothing else of it. Worked out from the first
 * moment, so what it follows the sound with is where the page's is by the
 * time it is drawn from.
 */
const hear = (port: MessagePort, { slope, response, motion }: ISceneEar) => {
  deafen();
  let answer: ISceneAnswer | undefined;
  let ears: ISceneHearing | undefined;
  let before: number | undefined;
  const own = hearSound(port, (fresh, now) => {
    if (!latest) {
      return;
    }
    ears ??= createSceneHearing(latest.frame.musicRun[0]);
    answer ??= createSceneAnswer(latest.frame);
    const elapsedMs = before === undefined ? 0 : now - before;
    before = now;
    const heard = answer.apply(
      {
        ...latest.frame,
        ...ears.hear({
          fresh,
          points: fresh.points,
          waveform: fresh.waveform,
          slope,
          realDeltaMs: elapsedMs,
          heardGapMs: elapsedMs,
          deltaMs: elapsedMs * motion,
        }),
      },
      response,
      elapsedMs * motion,
    );
    if (own.isOwn()) {
      latest = { ...latest, frame: heard };
      latestAt = now;
    }
  });
  hearing = own;
};

const draw = (request: TDrawRequest): TSceneWorkerReply => {
  keepTexture(request);
  const isHeardHere = hearing?.isOwn() === true;
  hearing?.pageTold();
  latest =
    isHeardHere && latest
      ? { ...request, frame: { ...request.frame, ...soundOf(latest.frame) } }
      : request;
  latestAt = performance.now();
  if (pacingFrame === undefined) {
    pacingFrame = scope.requestAnimationFrame(tick);
  }
  if (sceneClock.drawnAt() === undefined) {
    paceSchedule.restart();
    return drawPaced(request, performance.now());
  }
  return {
    kind: 'drawn',
    accent: program?.musicAccent() ?? 0,
    cost: lastReading,
    skipped: false,
    intervalMs: sceneClock.intervalMs(),
    shown: { frames: shownFrames, atMs: shownAt, turn: shownTurn },
  };
};

scope.onmessage = ({ data }) => {
  if (data.kind === 'attach') {
    attach(data.canvas);
    return;
  }
  if (data.kind === 'retire') {
    retire().catch(() => scope.postMessage({ kind: 'retired' }));
    return;
  }
  if (data.kind === 'idle') {
    stopPacing();
    // Hidden (covered, minimised, on another desktop), out of sight, or
    // asleep through a long silence with its last picture on the canvas.
    // What the next frame makes again is given back meanwhile, the program
    // and its passes kept, so coming back costs the first frame an
    // allocation and no compile.
    program?.rest?.();
    post?.shed();
    frosting.shed();
    return;
  }
  if (data.kind === 'probe') {
    probing.ask(data.id, data.rects);
    return;
  }
  if (data.kind === 'frost') {
    frosting.ask(data.panes);
    return;
  }
  if (data.kind === 'hear') {
    hear(data.port, data.by);
    return;
  }
  if (data.kind === 'deafen') {
    deafen();
    return;
  }
  if (data.kind === 'put-away') {
    putAway();
    return;
  }
  if (data.kind === 'come-back') {
    comeBack();
    return;
  }
  if (data.kind === 'load') {
    track(load(data.pack, data.unwatched)).then((result) => {
      scope.postMessage({ kind: 'loaded', id: data.id, result });
      // A look changed with the window put away is built, so the page knows
      // that it can be, and not kept.
      return isPutAway ? letGoOfCard() : undefined;
    });
    return;
  }
  try {
    scope.postMessage(draw(data));
  } catch (error) {
    scope.postMessage({
      kind: 'error',
      log: String(error),
      error: workerErrorOf(error),
    });
  }
};
