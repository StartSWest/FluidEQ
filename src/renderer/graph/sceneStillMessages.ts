import type { IGridToneReading, TGridRect } from 'common/sceneGridCheck';
import type { IGridEdgeReading } from 'common/sceneGridEdges';
import type { IGridLevelReading } from 'common/sceneGridHeights';
import type { IScenePack } from 'common/scenePacks';
import type { IStudioAgentMoment, TStudioAgentSound } from 'common/studioAgent';
import type { IWorldReport } from 'common/worldNotes';
import type { IFlashSummary } from './sceneFlashMeter';
import type { ISceneFrame } from './sceneGl';

/**
 * What the page asks the scene still worker for, and what it answers.
 *
 * A picture is either the showcase's kick (`frames` absent) or a moment a
 * member caught (`frames`, oldest first). A sample is the showcase read back
 * small, for the window's tint to be measured from.
 */
export type TSceneStillRequest =
  | {
      kind: 'still';
      id: number;
      pack: IScenePack;
      accent: readonly [number, number, number];
      /** The time of day to draw at, 0 night to 100 day (`sceneDaylight.ts`). */
      daylight: number;
      frames?: readonly ISceneFrame[];
      /**
       * PNG instead of the gallery's WebP, for the picture written beside a
       * project so the member's AI can look at what it just made: it is read
       * by whatever assistant they use, and PNG is the one every one of them
       * opens. It never travels, so the size a WebP saves buys nothing here.
       */
      format?: 'png';
    }
  | {
      kind: 'sample';
      id: number;
      pack: IScenePack;
      accent: readonly [number, number, number];
      /** The time of day to draw at, 0 night to 100 day (`sceneDaylight.ts`). */
      daylight: number;
    }
  | {
      /**
       * A picture the member's AI asked for over the Studio's agent door:
       * any of the shapes a panel takes, under the test music or silence, at
       * a moment of the caller's choosing, and the driver's own words when
       * the shader does not compile.
       */
      kind: 'agent';
      id: number;
      pack: IScenePack;
      accent: readonly [number, number, number];
      /** The time of day to draw at, 0 night to 100 day (`sceneDaylight.ts`). */
      daylight: number;
      width: number;
      height: number;
      sound: TStudioAgentSound;
      seconds?: number;
      /** The test music's tempo, when not its own. */
      tempo?: number;
      spectrumRect: readonly [number, number, number, number];
      /**
       * Where the scene's panel stands on the picture, when the picture is
       * more than the panel (`sceneView.ts`): the Compact player's column.
       */
      view?: readonly [number, number, number, number];
      /** The window cannot be seen: link without waiting on frames. */
      unseen: boolean;
      /** `uCamera` for every frame, already inside the scene's limits. */
      camera?: readonly [number, number, number];
      /** Where the pointer rests, and whether it is pressed. */
      pointer?: { x: number; y: number; pressed: boolean };
      /** A tap this many seconds before the picture. */
      tap?: { x: number; y: number; seconds: number };
    }
  | {
      /**
       * How much of the scene flashes over `frames` - the demo song as a
       * scene hears it (`sceneFlashMusic.ts`) - drawn at `width` x `height`,
       * for the review of a scene before it is published
       * (`sceneFlashMeasure.ts`). Answered by progress as it goes, then once.
       */
      kind: 'flash';
      id: number;
      pack: IScenePack;
      /** The time of day, 0 night to 100 day; the scene's own when absent. */
      daylight?: number;
      frames: readonly ISceneFrame[];
      width: number;
      height: number;
    }
  | {
      /**
       * Where a graph scene lights up for each of `tones`, drawn at each of
       * `cases` (`sceneStillGrid.ts`), for the grid check
       * (`common/sceneGridCheck.ts`). Answered by progress as it goes, then
       * once. Run in a worker of its own (`sceneGridMeasure.ts`), which is
       * told when the page cannot be seen, as the shared one is.
       */
      kind: 'grid';
      id: number;
      pack: IScenePack;
      accent: readonly [number, number, number];
      daylight: number;
      tones: readonly number[];
      /**
       * Levels in dB under the peak, each played across the whole band
       * after the tones, and read for how far up the band they reach
       * (`common/sceneGridHeights.ts`). Absent: heights are not measured.
       */
      levels?: readonly number[];
      cases: readonly {
        width: number;
        height: number;
        spectrumRect: TGridRect;
        /** The plot's span, for its strips past the spectrum. */
        range: readonly [number, number];
      }[];
      /**
       * The tones again with the graph's analyser slope on, drawn at the
       * cases at these indexes (`sceneGridMeasure.ts`). Absent: not asked.
       */
      slope?: { dbPerOctave: number; cases: readonly number[] };
    };

/**
 * The page telling the worker whether it can be seen, as that changes: not a
 * request, answered by nothing and queued behind nothing, because the one it
 * matters to is a link already waiting on frames that stopped coming.
 */
export interface ISceneStillVisibility {
  kind: 'visibility';
  hidden: boolean;
}

/**
 * Why a worker gave a scene up: its context was lost right after one of its
 * own frames held the GPU (`gpu-reset`), lost with nothing to blame
 * (`context-lost`), or a frame took far too long (`too-heavy`).
 */
export type TSceneStillRefusal = 'context-lost' | 'gpu-reset' | 'too-heavy';

/**
 * Undefined `blob` or `pixels`: this machine could not draw the scene.
 * `refused`: and it must not be asked to again this session, and why.
 * `uncompiled`: the scene's code would not build, so no frame was tried.
 */
export type TSceneStillReply =
  | {
      kind: 'still';
      id: number;
      blob?: Blob;
      refused?: TSceneStillRefusal;
      uncompiled?: true;
    }
  | {
      kind: 'sample';
      id: number;
      pixels?: Uint8Array;
      refused?: TSceneStillRefusal;
    }
  | {
      kind: 'agent';
      id: number;
      /** A JPEG of the size asked for. */
      image?: Blob;
      /** The GPU's time for the kept frame, at `renderWidth` x `renderHeight`. */
      drawMs?: number;
      renderWidth?: number;
      renderHeight?: number;
      /** What the music was doing at the kept frame. */
      moment?: IStudioAgentMoment;
      /** What became of a 3D world, when the pack has one. */
      world?: IWorldReport;
      /** The shader did not compile, in the driver's words. */
      log?: string;
      /** It built, and its frame would take this computer far too long. */
      hopeless?: true;
      refused?: TSceneStillRefusal;
    }
  | {
      kind: 'flash-progress';
      id: number;
      framesDone: number;
      framesTotal: number;
    }
  | {
      kind: 'flash';
      id: number;
      /** Undefined when it could not be measured: `log` or `refused` say why. */
      summary?: IFlashSummary;
      /** PNGs of the frames around the worst moment, oldest first. */
      filmstrip?: Blob[];
      /** Which of them is the worst moment. */
      worst?: number;
      /** The shader did not compile, in the driver's words. */
      log?: string;
      refused?: TSceneStillRefusal;
    }
  | {
      kind: 'grid-progress';
      id: number;
      done: number;
      total: number;
    }
  | {
      kind: 'grid';
      id: number;
      /** For each case, each tone in the order asked; undefined if unmeasured. */
      readings?: IGridToneReading[][];
      /** For each case, each level in the order asked, where levels were. */
      levelReadings?: IGridLevelReading[][];
      /** For each case, its strips past the spectrum, where levels were. */
      edgeReadings?: IGridEdgeReading[][];
      /** For each slope case, each tone in the order asked, where asked. */
      slopeReadings?: IGridToneReading[][];
      /** The shader did not compile, in the driver's words. */
      log?: string;
      refused?: TSceneStillRefusal;
    };
