/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ISceneFrame } from '../graph/sceneGl';
import type { TSceneProbeRect } from '../graph/sceneInk';
import type { ISceneRunnerProbe } from '../graph/sceneRunnerTypes';
import { FULL_VIEW, sceneViewOf, type TSceneView } from '../graph/sceneView';
import ScenePreview, { type TPreviewTrouble } from '../plus/ScenePreview';
import { useHoldGraphAutoCycle } from '../utils/graphAutoCycle';
import type { IAmpPicture } from './ampGround';
import { stageFrostPanes, type IStageGlass } from './stageFrost';
import type { IGraphScenePack } from './useGraphScenePack';
import { layoutBoxIn, type ILayoutBox } from '../utils/layoutBox';

interface IPlayerStageProps {
  /** The Plus visualizer to draw, loaded and not troubled; none otherwise. */
  scene: IGraphScenePack | undefined;
  onTrouble: (trouble: TPreviewTrouble) => void;
  /** A newer version would not build and an earlier one plays on. */
  onVersionFailed?: () => void;
  /**
   * The scene's own panel, where it is framed, on a stage larger than it:
   * the amp's top part, while the stage is the whole window (the Backdrop);
   * null until the panel is on the page. Absent, the stage is the panel.
   *
   * The element, not a ref to it: the panel stands after the stage on the
   * page, so it is attached after the stage's own effects run, and a ref read
   * there was still empty. The stage then framed the scene to the whole
   * window — the top third of it in the panel, a sun with no city — until
   * the scene itself changed, which on a first launch its loading did and
   * on an unfold from one line nothing does (Ivan, 2026-10-27).
   */
  panel?: HTMLElement | null;
  /**
   * Hears how bright the picture is behind the amp's glass and behind the
   * song's words, as it plays (`ampGround.ts`). Absent, nothing is read.
   */
  onPicture?: (picture: IAmpPicture) => void;
  /** The blur of the amp's glass over it, in CSS pixels; none at 0. */
  frostPx?: number;
}

/** The whole picture: the folded line's, and the stage's until measured. */
const WHOLE_PICTURE: readonly TSceneProbeRect[] = [[0, 0, 1, 1]];

const share = (value: number) =>
  Math.round(Math.min(1, Math.max(0, value)) * 1000) / 1000;

/**
 * Where the amp's grounds lie on the stage, as the probe takes them
 * (`TSceneProbeRect`), in `IAmpPicture`'s order: the glass behind the
 * transport's keys, the glass from the top panel's foot down, and the song's
 * words on the picture.
 */
const groundPlaces = (
  stage: ILayoutBox,
  glassTop: number,
  panelFoot: number,
  words: ILayoutBox | undefined,
): readonly TSceneProbeRect[] => {
  if (stage.width <= 0 || stage.height <= 0) {
    return WHOLE_PICTURE;
  }
  const top = Math.min(share((glassTop - stage.top) / stage.height), 0.998);
  const foot = Math.min(
    Math.max(top + 0.001, share((panelFoot - stage.top) / stage.height)),
    0.999,
  );
  const keys: TSceneProbeRect = [0, top, 1, foot];
  const decks: TSceneProbeRect = [0, foot, 1, 1];
  if (!words || words.width <= 0 || words.height <= 0) {
    return [keys, decks, [0, 0, 1, Math.max(top, 0.001)]];
  }
  const left = share((words.left - stage.left) / stage.width);
  const wordsTop = share((words.top - stage.top) / stage.height);
  return [
    keys,
    decks,
    [
      left,
      wordsTop,
      Math.max(left + 0.001, share(left + words.width / stage.width)),
      Math.max(wordsTop + 0.001, share(wordsTop + words.height / stage.height)),
    ],
  ];
};

const sameGlass = (a: IStageGlass | undefined, b: IStageGlass) =>
  a?.height === b.height &&
  a.headerFoot === b.headerFoot &&
  a.frostTop === b.frostTop;

const samePlaces = (
  a: readonly TSceneProbeRect[],
  b: readonly TSceneProbeRect[],
) =>
  a.length === b.length &&
  a.every((rect, at) => rect.every((edge, side) => edge === b[at][side]));

/**
 * THE PICTURE BEHIND THE AMP: the graph's Plus visualizer, drawn behind the
 * top panel and the transport, and in the Backdrop behind the whole window.
 * One runner for it, as the graph has one. Without one, the amp's flat
 * floor, which a standard look is drawn over (`PlayerHero`).
 *
 * IN THE BACKDROP THE TOP PART IS STILL THE SCENE'S PANEL (Ivan, 2026-10-25:
 * "the scenes need to display on the top part, they just complete the rest
 * of the content down", "similar to what we do on the full app backdrop").
 * The stage is the window's size, and the scene is told where its panel
 * stands on it (`view`, `sceneView.ts`), exactly as the full app's Backdrop
 * keeps the graph its panel: the picture in the top part is the one it is
 * in every other mode, and the rest of the window is more of the same scene,
 * its coordinates running on past the panel's edges. Measured whenever the
 * stage or the panel changes size, and as the column the panel stands in
 * scrolls.
 */
const PlayerStage = ({
  scene,
  onTrouble,
  onVersionFailed,
  panel,
  onPicture,
  frostPx = 0,
}: IPlayerStageProps) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<TSceneView>(FULL_VIEW);
  // Where the picture is read for the amp's grounds: the whole of it until
  // the stage and its panel are measured, and behind the folded line.
  const [places, setPlaces] = useState(WHOLE_PICTURE);
  // Where the amp's glass lies on it (`stageFrost.ts`).
  const [glass, setGlass] = useState<IStageGlass>();
  // How much of the panel the transport stands over, from its foot: the
  // scene's band stands on it (`bandAboveControls`).
  const [coveredShare, setCoveredShare] = useState(0);
  useLayoutEffect(() => {
    const host = panel ?? layerRef.current?.closest('.player-top');
    const transport = host?.querySelector('.player-dock');
    if (
      !(host instanceof HTMLElement) ||
      !(transport instanceof HTMLElement) ||
      typeof ResizeObserver === 'undefined'
    ) {
      setCoveredShare(0);
      return undefined;
    }
    const measure = () => {
      const panelBox = layoutBoxIn(host, host);
      const transportBox = layoutBoxIn(transport, host);
      const share =
        panelBox && transportBox && panelBox.height > 0
          ? (panelBox.top + panelBox.height - transportBox.top) /
            panelBox.height
          : 0;
      setCoveredShare((before) =>
        Math.abs(before - share) < 0.002 ? before : share,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    observer.observe(transport);
    return () => observer.disconnect();
  }, [panel]);
  // Which scene has drawn its first frame: Auto counts a look's time on
  // screen from it, as the graph's canvas does (`SceneCanvas`), so a scene
  // still compiling is never passed over before it has drawn.
  const identity = scene?.identity;
  const [drawnIdentity, setDrawnIdentity] = useState<string>();
  const drawnRef = useRef<string | undefined>(undefined);
  useHoldGraphAutoCycle(identity !== undefined && drawnIdentity !== identity);
  const onDrawn = useCallback(() => {
    if (identity !== undefined && drawnRef.current !== identity) {
      drawnRef.current = identity;
      setDrawnIdentity(identity);
    }
  }, [identity]);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof ResizeObserver === 'undefined') {
      viewRef.current = FULL_VIEW;
      setPlaces(WHOLE_PICTURE);
      return undefined;
    }
    const layGlass = (next: IStageGlass) =>
      setGlass((before) => (sameGlass(before, next) ? before : next));
    if (!panel) {
      viewRef.current = FULL_VIEW;
      setPlaces(WHOLE_PICTURE);
      // Folded to one line, whose glass is its lower half
      // (`_miniPlayerStage.scss`, with no transport to start from).
      const measureLine = () =>
        layGlass({
          height: layer.offsetHeight,
          headerFoot: 0,
          frostTop: layer.offsetHeight / 2,
        });
      measureLine();
      const line = new ResizeObserver(measureLine);
      line.observe(layer);
      return () => line.disconnect();
    }
    const measure = () => {
      // Laid out, never drawn: the column's opening turns the panel and the
      // transport as it plays, and framed from their drawn boxes the scene
      // was framed for a strip until something happened to measure again
      // (`layoutBoxIn`).
      const root = layer.offsetParent;
      const panelBox =
        root instanceof HTMLElement ? layoutBoxIn(panel, root) : undefined;
      const layerBox =
        root instanceof HTMLElement ? layoutBoxIn(layer, root) : undefined;
      if (!panelBox || !layerBox) {
        viewRef.current = FULL_VIEW;
        return;
      }
      viewRef.current = sceneViewOf(panelBox, layerBox);
      const panelBottom = panelBox.top + panelBox.height;
      // Where the panel's foot stands on the stage, and where its transport
      // starts: the frost under the amp's panes starts at the transport, and
      // the shade that holds the window dark at the foot
      // (`_miniPlayerStage.scss`).
      const transport = panel.querySelector('.player-dock');
      const transportBox =
        transport instanceof HTMLElement && root instanceof HTMLElement
          ? layoutBoxIn(transport, root)
          : undefined;
      const frostTop = transportBox ? transportBox.top : panelBottom;
      layer.style.setProperty(
        '--player-panel-foot',
        `${Math.round(panelBottom - layerBox.top)}px`,
      );
      layer.style.setProperty(
        '--player-frost-top',
        `${Math.round(frostTop - layerBox.top)}px`,
      );
      const header = root?.querySelector(':scope > .player-title');
      layGlass({
        height: layerBox.height,
        headerFoot: header instanceof HTMLElement ? header.offsetHeight : 0,
        frostTop: Math.round(frostTop - layerBox.top),
      });
      const words = panel.querySelector('.player-hero__now');
      const next = groundPlaces(
        layerBox,
        frostTop,
        panelBottom,
        words instanceof HTMLElement && root instanceof HTMLElement
          ? layoutBoxIn(words, root)
          : undefined,
      );
      setPlaces((before) => (samePlaces(before, next) ? before : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(layer);
    observer.observe(panel);
    const column = panel.closest('.player-body');
    column?.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      column?.removeEventListener('scroll', measure);
    };
  }, [panel]);

  const probe = useMemo<ISceneRunnerProbe | undefined>(
    () =>
      onPicture
        ? {
            rects: places,
            // One place read is the whole picture, behind every ground.
            heard: ([keys, decks = keys, words = keys]) =>
              onPicture({ keys, decks, words }),
          }
        : undefined,
    [places, onPicture],
  );

  const frost = useMemo(
    () => (glass ? stageFrostPanes(glass, frostPx) : undefined),
    [glass, frostPx],
  );

  const shapeFrame = useCallback(
    (frame: ISceneFrame): ISceneFrame =>
      viewRef.current === FULL_VIEW
        ? frame
        : { ...frame, view: viewRef.current },
    [],
  );

  return (
    <div
      ref={layerRef}
      className={`player-stage${scene ? ' has-scene' : ''}`}
      aria-hidden="true"
    >
      {scene && (
        <ScenePreview
          identity={scene.identity}
          madeBy={scene.madeBy}
          pack={scene.pack}
          look={{ lookId: scene.lookId, revision: scene.revision }}
          surface="player"
          label={scene.label}
          tuning={scene.tuning}
          wave={scene.wave}
          coveredShare={coveredShare}
          onTrouble={onTrouble}
          onVersionFailed={onVersionFailed}
          onDrawn={onDrawn}
          shapeFrame={panel !== undefined ? shapeFrame : undefined}
          probe={probe}
          frost={frost}
        />
      )}
    </div>
  );
};

export default PlayerStage;
