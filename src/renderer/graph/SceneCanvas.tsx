import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { premiumLookId, type IScenePack } from 'common/scenePacks';
import type { TSceneFailure } from 'main/scenePackStore';
import { useLiveAudioCapture } from '../audio/LiveAudioContext';
import { reportSceneColourControls } from '../utils/sceneAppColours';
import { reportOwnParams } from '../utils/sceneParamStore';
import useSceneChoices from '../utils/useSceneChoices';
import { reportOwnAmbient } from '../utils/sceneAmbientStore';
import {
  reportOwnResponse,
  useListenerResponse,
} from '../utils/sceneResponseStore';
import { blockScene, loadScenePack } from '../utils/scenePacks';
import { blockMemberScene, loadMemberScene } from '../utils/memberScenes';
import { useWatchedSceneWave } from '../utils/sceneWaveStore';
import { lastSceneBuild, reportSceneBuilt } from '../utils/sceneBuilds';
import { clearLookRefusal, refuseLook, type TLookRefusal } from './lookRefusal';
import {
  memberLookWouldNotBuild,
  memberVersionWouldNotBuild,
} from './lookRecovery';
import useMovableContainer from '../utils/useMovableContainer';
import { studioSpectrumRect } from '../studio/studioWave';
import type { ISceneFrame } from './sceneGl';
import type { ISceneDrawReport } from './sceneRunnerTypes';
import { forgetSceneDraw, reportSceneDraw } from '../utils/sceneDrawStats';
import { reportScenePlayed } from './sceneUpdateStore';
import useSceneRunner, { type ISceneSource } from './useSceneRunner';
import useSceneInk from './useSceneInk';
import { useHoldGraphAutoCycle } from '../utils/graphAutoCycle';
import { useSettling } from '../shell/appSettled';
import { usePointerSparks } from '../utils/pointerSparksStore';
import { createSceneInteraction } from './sceneInteraction';
import { readSceneCameraControl } from '../utils/sceneCameraControlStore';

import ScenePointerLayer from './ScenePointerLayer';
import windowGestures from './windowGestures';
import { FULL_VIEW, sceneViewOf, type TSceneView } from './sceneView';
import { publishGraphSceneRun, type IScenePlot } from './graphScenePlace';
import { useGraphArriving } from './graphArrival';
import { useGraphSceneBlur } from '../utils/graphOverlay';
import {
  isMemberScene,
  sceneIdentityOf,
  sceneMakerOfDrawable,
  sceneVersionOf,
  type TDrawableScene,
} from './sceneIdentity';
import { settlePreparedScene, takePreparedScene } from './scenePreload';

export type { TDrawableScene } from './sceneIdentity';
export { sceneIdentityOf } from './sceneIdentity';

interface ISceneCanvasProps {
  scene: TDrawableScene;
  /**
   * Where the canvas stands (`graphScenePlace`): the plot's own slot, or a
   * layer of the window — the Backdrop, the EQ column's — the size of that
   * layer, with the plot still its frame (`sceneView.ts`). A new one moves
   * the canvas there; it never makes another.
   */
  target: HTMLElement;
  /**
   * The graph's plot, while it is on screen and draws this scene. Absent,
   * the scene carries on as the plot last framed it.
   */
  plot: IScenePlot | undefined;
}

/** The canvas the scene is drawn on and where its panel stands on it. */
interface ICoverFrame {
  width: number;
  height: number;
  view: TSceneView;
}

// A hundredth of a pixel on a wide window: a resize observer's fractional
// boxes change by less than that without anything having moved.
const VIEW_EPSILON = 1e-5;

const isSameCover = (a: ICoverFrame | undefined, b: ICoverFrame): boolean =>
  a !== undefined &&
  a.width === b.width &&
  a.height === b.height &&
  a.view.every(
    (value, index) => Math.abs(value - b.view[index]) < VIEW_EPSILON,
  );

/**
 * The graph's Plus look, or a member's scene, drawn on the GPU — one renderer
 * for it, above the pages (`GraphScene`), wherever it is drawn.
 *
 * Drawn INSTEAD of the plot's 2D trace, never alongside: two canvases
 * painting the same region is double the fill for a picture that is worse.
 * The loop itself is `useSceneRunner`; what this decides is where the scene
 * comes from, what failing means for it, and where its canvas stands.
 *
 * EVERY FAILURE PATH IS THE SAME PATH. A shader that will not compile, a GPU
 * context lost twice running, a GPU stalled even at an eighth of the panel
 * and the slow rate, no graphics to draw with - each sets the scene aside to
 * its store with its reason (`lookRefusal.ts`), `useSceneLook` answers null,
 * and the chart shows the scene's own state in its place with Try again
 * (`sceneTrouble.ts`). Never a standard look standing in for it (Ivan,
 * 2026-11-14: "only the full scene can show, always"). A first lost context
 * is restored by the worker and the same scene drawn again.
 *
 * A VERSION THAT WILL NOT COMPILE IS NOT A FAILURE OF THE SCENE. The version
 * before it plays on — the one already drawn, or the last one that built here
 * (`sceneBuilds.ts`) — and the driver's words go to the log. Only a scene with
 * nothing of it that builds is set aside.
 *
 * How it is run — its size ladder, whether it is compiled ahead, what a GPU
 * reset costs it — follows from who made it (`sceneRules.ts`), exactly as it
 * does on the desktop, in the Library's player and on the Studio's stage. How
 * its picture reaches the screen does not: that is the same for every scene.
 */
export default function SceneCanvas({
  scene,
  target,
  plot,
}: ISceneCanvasProps) {
  const member = isMemberScene(scene);
  // A scene this listener made is one they have watched: the source says so
  // below, and the runner alone decides what follows (`sceneRules.ts`).
  const madeBy = sceneMakerOfDrawable(scene);
  const key = sceneIdentityOf(scene);
  const version = sceneVersionOf(scene);
  const name = scene.names.en;
  const { names } = scene;
  const source = useMemo<ISceneSource>(() => {
    // What the graph had to put aside, said where it was picked
    // (`lookRefusal.ts`), and shown in its place (`sceneTrouble.ts`).
    const lookId = member ? key : premiumLookId(key);
    const refused = (reason: TLookRefusal) => refuseLook(lookId, names, reason);
    const failed = (reason: TSceneFailure) =>
      refused(reason === 'compile' ? 'compile' : 'driver');
    return member
      ? {
          identity: key,
          surface: 'graph',
          lookId,
          version: String(version),
          name,
          load: () => loadMemberScene(key),
          block: () => {
            refused('unavailable');
            blockMemberScene(key);
          },
          // Why, in the driver's words, is the runner's line in the log
          // (`common/sceneFailureLog.ts`); here it is set aside.
          reportFailure: (reason) => {
            // Set aside first: where the graph's choice lands is how the
            // recovery knows the listener has not chosen something else.
            blockMemberScene(key);
            if (reason !== 'compile') {
              failed(reason);
              return;
            }
            // A better copy before any word of it (`lookRecovery.ts`).
            memberLookWouldNotBuild(lookId, names).catch(() =>
              refused('compile'),
            );
          },
          versionFailed: () => {
            memberVersionWouldNotBuild(lookId).catch(() => undefined);
          },
          lastBuilt: () => lastSceneBuild(key),
          built: () => {
            clearLookRefusal(lookId);
            reportSceneBuilt(key, String(version));
          },
          tooSlow: () => {
            refused('heavy');
            blockMemberScene(key);
          },
          madeBy,
        }
      : {
          identity: key,
          surface: 'graph',
          lookId,
          version: String(version),
          name,
          load: () => loadScenePack(key),
          block: () => {
            refused('unavailable');
            blockScene(key);
          },
          reportFailure: (reason) => {
            failed(reason);
            blockScene(key);
          },
          lastBuilt: () => lastSceneBuild(premiumLookId(key)),
          built: () => {
            clearLookRefusal(lookId);
            reportSceneBuilt(lookId, String(version));
          },
          // A slow session is a fact about the machine right now, not about
          // the pack: set aside until Try again or the next launch.
          tooSlow: () => {
            refused('heavy');
            blockScene(key);
          },
          madeBy,
        };
  }, [member, madeBy, key, version, name, names]);

  // The music it answers, held open here as well as by the plot: off the
  // graph's page, in the Backdrop, nothing else may be listening.
  useLiveAudioCapture(true);

  // Which scene has drawn its first frame. Kept by identity, because the
  // next look is handed to this same canvas and starts from nothing again; a
  // new version of the same scene is swapped in place and stays settled.
  const [drawnIdentity, setDrawnIdentity] = useState<string>();
  const drawnRef = useRef<string | undefined>(undefined);
  // The automatic switching counts a look's time from its first frame, not
  // from the moment it was chosen (`graphAutoCycle.ts`).
  useHoldGraphAutoCycle(drawnIdentity !== key);
  // The pack of the scene ON SCREEN, for what it throws from the hand
  // (`ScenePointerLayer`): the pack built is held until its first frame is
  // drawn. Taken as it was built, the next scene's pieces were thrown over
  // the last one's picture, which stays up until that frame
  // (`shownGraphScene.ts`).
  const builtRef = useRef<{ identity: string; pack: IScenePack } | undefined>(
    undefined,
  );
  const [shownPack, setShownPack] = useState<IScenePack>();
  const panel = plot?.panel;
  const onDrawn = useCallback(
    (
      frame: ISceneFrame,
      _scale: number,
      _accent: number,
      _heard: ISceneFrame,
      report: ISceneDrawReport,
    ) => {
      if (frame.fade > 0 && drawnRef.current !== key) {
        drawnRef.current = key;
        setDrawnIdentity(key);
        const built = builtRef.current;
        if (built?.identity === key) {
          setShownPack(built.pack);
        }
      }
      // The Processes dialog says what it is costing.
      reportSceneDraw('graph', name, report);
    },
    [key, name],
  );
  // Its line in the Processes dialog goes when it stops being drawn
  // anywhere. Not when the look changes: the next scene is drawn in this same
  // place and takes the line over.
  useEffect(() => () => forgetSceneDraw('graph'), []);

  // The listener's own attack and release for this visualizer, from the
  // graph's menu, over the timing its pack came with.
  const { lookId } = scene;
  const chosen = useListenerResponse(lookId);
  // And the visualizer's own controls and colours, from the same menu.
  const choices = useSceneChoices(lookId);
  const tuning = useMemo(
    () =>
      chosen || choices
        ? {
            ...(chosen ? { response: chosen } : {}),
            ...choices,
          }
        : undefined,
    [chosen, choices],
  );
  const authorId = isMemberScene(scene) ? scene.authorId : undefined;
  const onLoaded = useCallback(
    (pack: IScenePack) => {
      builtRef.current = { identity: key, pack };
      // A new version of the scene on screen is drawn from the next frame,
      // swapped in place; any other waits for its first (`onDrawn`).
      if (drawnRef.current === key) {
        setShownPack(pack);
      }
      reportOwnResponse(lookId, pack.response);
      // What the menu draws a row from: the controls this pack declares.
      reportOwnParams(lookId, pack.params);
      // And the sliders of its elements in the window.
      reportOwnAmbient(lookId, pack.ambient?.params);
      // And the colours it chose, which the window's own follow.
      reportSceneColourControls(lookId, pack);
      // Every version that becomes the drawn one, an update swapped in place
      // included: the picker's "new" marks and the graph's one notice.
      reportScenePlayed({
        lookId,
        version: pack.version,
        names: pack.names,
        ...(authorId ? { authorId } : {}),
      }).catch(() => undefined);
    },
    [key, lookId, authorId],
  );

  // The viewer's hands on the scene: a camera to turn where the scene has
  // one, the pointer and taps where it answers them. One for the life of the
  // renderer, so a camera turned on the plot is still turned when the plot
  // comes back.
  const interaction = useMemo(
    () => createSceneInteraction(readSceneCameraControl),
    [],
  );

  const layerName = target.dataset.sceneLayer;
  // The same test as `layer` below: a layer is an element that names one.
  const isOnLayer = Boolean(layerName);
  // Whether anybody can see the canvas, as the runner answers it (`onShown`).
  // Assumed seen until it answers, as the runner assumes: assumed unseen,
  // the window would let the scene of the picture on screen go before the
  // runner had said a word (`shownGraphScene.ts`).
  const [isShown, setIsShown] = useState(true);
  // A window coming back is not shown before its scene's first frame
  // (`shell/appSettled.ts`): on its way until then, or until this canvas is
  // taken off the graph, which is where a scene that cannot be drawn ends.
  // Only where somebody could see it: a canvas the runner calls unseen draws
  // no frame at all, and the window would wait for one for good.
  useSettling('scene', isShown && drawnIdentity !== key);
  // The plot's loading and its reset read this (`ScenePlot`), and the
  // window's elements whether there is a picture to keep them for
  // (`GraphScene`).
  useLayoutEffect(() => {
    publishGraphSceneRun({
      interaction,
      isOnLayer,
      isShown,
      ...(drawnIdentity === undefined ? {} : { drawnIdentity }),
    });
  }, [interaction, drawnIdentity, isOnLayer, isShown]);
  useLayoutEffect(() => () => publishGraphSceneRun(undefined), []);
  // A scene Auto built ahead goes on without the plot's loading ring
  // (`scenePreload.ts`) until its first frame says so through the run above,
  // published first in this same commit so the plot never sees neither; and
  // a scene handed over or put away before drawing gives the claim up.
  useLayoutEffect(() => {
    if (drawnIdentity === key) {
      settlePreparedScene(key);
    }
  }, [drawnIdentity, key]);
  useLayoutEffect(() => () => settlePreparedScene(key), [key]);

  // The root marked with the layer the scene is drawn on while it is there
  // (`data-scene-layer`, `sceneCover.ts`): `is-scene-column` lifts the EQ
  // head over the picture, and the drawings that read their colours from the
  // root (`readSurface`, the level meter's wells) are told by its class,
  // which is what their cache of those colours watches.
  //
  // Only once the canvas has drawn its first frame, which is where the
  // scene's own fade starts: marked at mount, the head, the tab row and the
  // legend took their over-the-picture faces while the scene was still
  // compiling, so the top bar changed first and the picture came in after it
  // (Ivan, 2026-11-17: "it all has to paint together, with a fade"). Kept
  // while the next look is handed to this same canvas, so a change of scene
  // does not take the faces off and put them back. `layerName` is read above,
  // where the run says whether the canvas is on a layer.
  const hasDrawn = drawnIdentity !== undefined;
  useLayoutEffect(() => {
    if (!layerName || !hasDrawn) {
      return undefined;
    }
    const mark = `is-scene-${layerName}`;
    const root = document.documentElement;
    root.classList.add(mark);
    return () => root.classList.remove(mark);
  }, [layerName, hasDrawn]);

  // On a layer, the layer's size and where the plot's panel stands on it.
  // Measured whenever either box changes: the graph moving down the column
  // changes its size with it, as a fraction of the window's grid. With no
  // plot the panel stays where it last stood, so leaving the graph's page
  // under the Backdrop leaves the picture as it was; never framed at all
  // (a launch onto a page without the graph), the panel is the window.
  const layer = layerName ? target : undefined;
  const viewRef = useRef<TSceneView>(FULL_VIEW);
  const [cover, setCover] = useState<ICoverFrame>();
  useLayoutEffect(() => {
    if (!layer || typeof ResizeObserver === 'undefined') {
      setCover(undefined);
      return undefined;
    }
    const measure = () => {
      const canvas = layer.getBoundingClientRect();
      if (panel) {
        viewRef.current = sceneViewOf(panel.getBoundingClientRect(), canvas);
      }
      const next: ICoverFrame = {
        width: Math.round(canvas.width),
        height: Math.round(canvas.height),
        view: viewRef.current,
      };
      setCover((previous) => (isSameCover(previous, next) ? previous : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (panel) {
      observer.observe(panel);
    }
    observer.observe(layer);
    return () => observer.disconnect();
  }, [layer, panel]);
  // Only the layer's own: the render that moves the canvas onto the plot
  // still holds the last layer's box until the effect above clears it.
  const frame = layer ? cover : undefined;
  // On the EQ column, the head's words and the graph's figures are inked for
  // the picture behind them.
  const ink = useSceneInk(layerName === 'column' ? layer : undefined);

  // The wave as the plot last drew it, carried on with the picture off the
  // graph; before any plot, the wave it is watched with where there is no
  // grid (`useWatchedSceneWave`).
  const { spectrumRange } = scene;
  const watchedWave = useWatchedSceneWave(lookId, scene.wave);
  const watchedSpectrum = useMemo(
    () => studioSpectrumRect({ spectrumRange }, watchedWave),
    [spectrumRange, watchedWave],
  );
  const plotted = plot?.spectrumRect;
  const [lastPlotted, setLastPlotted] = useState(plotted);
  useLayoutEffect(() => {
    if (plotted) {
      setLastPlotted(plotted);
    }
  }, [plotted]);
  const spectrumRect = plotted ?? lastPlotted ?? watchedSpectrum;

  const width = frame?.width ?? plot?.width ?? 0;
  const height = frame?.height ?? plot?.height ?? 0;
  // On a layer, its picture held while the window changes size for full
  // screen: the plot is framing it through every layout in between, and only
  // a frame of the size it settles at lets it go (`sceneWorkerClient.ts`).
  const arriving = useGraphArriving();
  // The graph's Blur over this scene, where it lays one: drawn at the
  // pixels that survive it (`sceneBlurScale.ts`).
  const blurPx = useGraphSceneBlur();
  const sceneRef = useSceneRunner({
    source,
    ...(blurPx > 0 ? { blurPx } : {}),
    width,
    height,
    spectrumRect,
    ...(frame ? { view: frame.view } : {}),
    held: layer !== undefined && arriving,
    tuning,
    onDrawn,
    onLoaded,
    onShown: setIsShown,
    interaction,
    placement: target,
    ...(ink ? { probe: ink } : {}),
    adopt: takePreparedScene,
  });

  // On the plot, not on the scene's own layer, which takes no pointer: the
  // drawing and its handles lie over it. Heard before them, in the capture,
  // and every press that is not the scene's goes on to them untouched.
  useEffect(() => {
    const plotElement = panel?.closest<HTMLElement>('.graph-plot');
    if (!panel || !plotElement) {
      return undefined;
    }
    return interaction.attach(plotElement, {
      frame: () => panel.getBoundingClientRect(),
      owns: (element) =>
        Boolean(
          element.closest(
            '.graph-edit-point, .graph-width, .chart-limit, .chart-presence',
          ),
        ),
    });
  }, [interaction, panel]);

  // The worker's canvas goes in one container that is moved from place to
  // place, so the canvas, its worker and its compiled program are the same
  // ones wherever the scene is drawn.
  const container = useMovableContainer(target);
  const sparks = usePointerSparks();
  return (
    <>
      {createPortal(
        <div
          ref={sceneRef}
          className="chart-scene-canvas"
          aria-hidden="true"
          // The graph's Blur where it is this scene's: on the element itself,
          // because the scene is often drawn on the layer behind the window,
          // outside the card that knows the blur.
          style={{
            width,
            height,
            ...(blurPx > 0 ? { filter: `blur(${blurPx}px)` } : {}),
          }}
        />,
        container,
      )}
      {/* What it throws from the mouse, while the Window colours menu's
          switch allows. On the column's layer beside the picture, following
          the mouse anywhere over the window; on the plot, over its panel,
          following the hands the plot gives the scene. */}
      {sparks &&
        shownPack?.pointer &&
        (layer
          ? createPortal(
              <ScenePointerLayer
                gestures={windowGestures}
                pointer={shownPack.pointer}
                ambient={shownPack.ambient}
                artwork={shownPack.artwork}
              />,
              container,
            )
          : panel &&
            createPortal(
              <ScenePointerLayer
                gestures={interaction.onGesture}
                pointer={shownPack.pointer}
                ambient={shownPack.ambient}
                artwork={shownPack.artwork}
              />,
              panel,
            ))}
    </>
  );
}
