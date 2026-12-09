/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ISceneFrame } from '../graph/sceneGl';
import { FULL_VIEW, sceneViewOf, type TSceneView } from '../graph/sceneView';
import ScenePreview, { type TPreviewTrouble } from '../plus/ScenePreview';
import { useHoldGraphAutoCycle } from '../utils/graphAutoCycle';
import type { IGraphScenePack } from './useGraphScenePack';
import { layoutBoxIn } from '../utils/layoutBox';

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
}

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
}: IPlayerStageProps) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<TSceneView>(FULL_VIEW);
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
    if (!layer || !panel || typeof ResizeObserver === 'undefined') {
      viewRef.current = FULL_VIEW;
      return undefined;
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
      // starts: the frost under the amp's panes rises through the transport
      // and is whole from the foot down, and the shade that holds the window
      // dark starts at the foot (`_miniPlayerStage.scss`).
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
      layer.style.setProperty(
        '--player-frost-ramp',
        `${Math.round(panelBottom - frostTop)}px`,
      );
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
        />
      )}
    </div>
  );
};

export default PlayerStage;
