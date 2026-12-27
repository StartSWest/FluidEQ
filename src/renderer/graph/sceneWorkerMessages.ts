import type { IScenePack } from 'common/scenePacks';
import type { ISceneResponse } from 'common/sceneResponse';
import type { IWorldReport } from 'common/worldNotes';
import type { ISceneFrostPane } from './sceneFrost';
import type { ISceneFrame } from './sceneGl';
import type { ISceneCostReading } from './sceneHealth';
import type { TSceneProbeRect } from './sceneInk';
import type { IWorkerError, IWorkerUncaught } from './workerErrors';

/**
 * The frames the worker has put on the canvas: a running count and the
 * newest one's time, both on the worker's own clock, so a rate is only ever
 * taken between two of these and never against the page's clock.
 */
export interface ISceneShownFrames {
  frames: number;
  atMs: number;
  /**
   * The box turn the newest of them was sent for (the draw's `turn`): what
   * says the picture on the canvas fits the box it stands in
   * (`sceneCanvasHold.ts`).
   */
  turn: number;
}

export interface ISceneDrawSize {
  width: number;
  height: number;
}

/** How the drawn picture is finished before it is shown (`scenePost.ts`). */
export interface ISceneFinish {
  /** Bring a smaller picture up with FSR; otherwise leave it small. */
  fsr: boolean;
  /** Smooth edges with FXAA at the size the canvas shows. */
  fxaa: boolean;
}

export type TSceneWorkerRequest =
  /** First, and once: the page's canvas, which this worker now draws on. */
  | { kind: 'attach'; canvas: OffscreenCanvas }
  /**
   * `unwatched`: another member's scene, which a GPU reset of its own takes
   * off at once (`sceneLosses.ts`).
   */
  | { kind: 'load'; id: number; pack: IScenePack; unwatched: boolean }
  /** Give up any load, free everything, then answer `retired`. */
  | { kind: 'retire' }
  | {
      kind: 'draw';
      /**
       * Which of the canvas box's turns this frame is for, handed back in
       * `shown` once a frame drawn from it is on the canvas.
       */
      turn: number;
      /**
       * What the scene hears. Its `timeSeconds` and `deltaMs` are the page's
       * own bookkeeping; the worker keeps the clock the scene is drawn on,
       * because only the worker is still drawing while the page is stalled.
       */
      frame: ISceneFrame;
      /** The pixels the scene is drawn at: the panel's, fewer, or more. */
      width: number;
      height: number;
      /**
       * The panel's own pixels. When they differ from the drawn size, the
       * picture is brought to them on the GPU before it is shown — or left
       * small for the compositor to stretch, when `finish` says so.
       */
      output: ISceneDrawSize;
      finish: ISceneFinish;
      clip: readonly [number, number, number, number];
      /**
       * The least time the page leaves between frames, 0 for every frame the
       * display offers: the pace the worker keeps on its own frames, on the
       * page's schedule (`createPaceSchedule`).
       */
      paceMs: number;
    }
  /**
   * The page's frame loop has stopped — hidden, out of sight, nothing to
   * draw — so the worker stops filling in frames until the next `draw`.
   */
  | { kind: 'idle' }
  /**
   * Read how bright the picture is inside each of `rects` every few drawn
   * frames and answer `probed` with this `id` (`sceneProbe.ts`); none
   * stops reading.
   */
  | { kind: 'probe'; id: number; rects: readonly TSceneProbeRect[] }
  /** The frosted glass over the canvas from now on (`sceneFrost.ts`). */
  | { kind: 'frost'; panes: readonly ISceneFrostPane[] }
  /**
   * Hear the sound by `port` from now on (`listening/soundLine.ts`), and draw
   * what is heard over the page's last frame while the page is held.
   */
  | { kind: 'hear'; port: MessagePort; by: ISceneEar }
  /** The page is back: its frames alone again. */
  | { kind: 'deafen' }
  /**
   * The window is put away, minimised or in the tray (`shell/windowAway.ts`):
   * everything the scene is drawn with is given back, its last picture left
   * on the canvas.
   */
  | { kind: 'put-away' }
  /** It is back: the scene is built again under that picture. */
  | { kind: 'come-back' };

/** What the page hears the music by, for a worker that hears it itself. */
export interface ISceneEar {
  /** The graph's slope (`sceneSlope.ts`), dB an octave. */
  slope: number;
  /** The scene's response, the listener's own over it. */
  response: ISceneResponse;
  /** How fast the scene's own time runs: reduced motion slows it. */
  motion: number;
}

export type TSceneBuildResult =
  | {
      kind: 'ready';
      rebuilt: boolean;
      /** What became of a 3D world: drawn, or its shader in its place. */
      world?: IWorldReport;
    }
  | { kind: 'compile'; log: string }
  | { kind: 'unavailable' }
  /**
   * The context was lost under the load (a GPU process crash, a driver
   * reset). Not the scene's failure: the page loads it again once the worker
   * says `restored`.
   */
  | { kind: 'lost' }
  | { kind: 'cancelled' };

export type TSceneWorkerReply =
  | { kind: 'loaded'; id: number; result: TSceneBuildResult }
  | {
      /** Submitted: the frame is on its way to the screen. */
      kind: 'drawn';
      accent: number;
      /**
       * What the GPU has been costing (`sceneGpuClock.ts`): the newest frame
       * it finished, and how many it still had in hand when this one came.
       */
      cost: ISceneCostReading;
      /**
       * Not drawn: the GPU already held two frames, and a third would only
       * queue. The page's next frame tries again.
       */
      skipped: boolean;
      /**
       * There is no scene to draw with yet, as while it is built again for a
       * window that has come back: a frame that says nothing of what one
       * costs, and is judged by nobody.
       */
      unbuilt?: boolean;
      /**
       * The interval frames are actually being drawn at, by the worker's own
       * animation clock — the display's beat at the listener's pace — which
       * is what a frame's cost is judged against and what the readout says.
       * Absent until two frames have been drawn.
       */
      intervalMs?: number;
      /** Frames put on the canvas so far, and the newest's time (`shownFrames`). */
      shown?: ISceneShownFrames;
    }
  | {
      kind: 'lost';
      /** The scene is not given its context back again. */
      fatal: boolean;
      /** Its own frame held the GPU right before the loss (`BLAMED_FRAME_MS`). */
      blamed: boolean;
    }
  | { kind: 'restored' }
  /**
   * The mean relative luminance inside each place of the ask `id`, 0 to 1,
   * in its order; NaN for a place off the canvas.
   */
  | { kind: 'probed'; id: number; luminances: number[] }
  /** Nothing is linking and nothing is held: the worker may be ended. */
  | { kind: 'retired' }
  /**
   * A frame threw: `log` says so, `error` carries it with the worker's stack
   * for the page to report (`workerErrors.ts`).
   */
  | { kind: 'error'; log: string; error?: IWorkerError }
  /** An error the worker could not handle (`relayUncaughtErrors`). */
  | IWorkerUncaught;
