/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { isMemberLookId } from 'common/memberScenes';
import { useLastShown } from '../audio/lastShown';
import { useLiveAudioCapture } from '../audio/LiveAudioContext';
import LightingToggle from '../graph/LightingToggle';
import GraphTrace from '../graph/GraphTrace';
import { frequencyScale } from '../graph/ChartController';
import { liveLevelScaleFor } from '../graph/graphPaper';
import SceneLikeButton from '../graph/SceneLikeButton';
import SceneTroubleState from '../graph/SceneTroubleState';
import type { ISceneTrouble } from '../graph/sceneTrouble';
import LibraryCoverArt from '../library/LibraryCoverArt';
import {
  useGraphAutoCycle,
  useGraphAutoCycleSeconds,
  useHoldGraphAutoCycle,
} from '../utils/graphAutoCycle';
import {
  useDrawnStyleLook,
  useGraphLook,
  useSelectedLookId,
  useSelectedSceneLookId,
} from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { useUsableMemberScenes } from '../utils/memberScenes';
import Marquee from './Marquee';
import PlayerIcon from './PlayerIcon';
import PlayerPaper from './PlayerPaper';
import PlayerReadouts from './PlayerReadouts';
import PlayerSource from './PlayerSource';
import type { TPlayerPage } from './PlayerMarkMenu';
import usePlayerGrid from './playerGrid';
import { useLibraryDeck } from './libraryDeck';
import usePlayerTrace from './playerTrace';
import { usePlaylistDeck } from './playlistDeck';
import type { IGraphScenePack } from './useGraphScenePack';
import usePlayerSource from './usePlayerSource';
import SongSoundChip from '../components/SongSoundChip';
import { SupportPetPerched } from '../SupportPet';
import { usePlayerPetShown } from './playerPet';
import PlayerTuneCurves from './PlayerTuneCurves';
import PlayerSmartEqDust from './PlayerSmartEqDust';

interface IPlayerHeroProps {
  /** The Plus visualizer drawn behind the panel, when there is one. */
  scene: IGraphScenePack | undefined;
  /** One is on its way: nothing is drawn here in the meantime. */
  isLoading: boolean;
  /** The chosen scene cannot play here: said in its place (`PlayerAmp`). */
  trouble: ISceneTrouble | undefined;
  onRetry: (lookId: string) => void;
  onOpenPage: (page: TPlayerPage) => void;
  /** A supporter's pet hears the music (`SupportPet`). */
  hasContributed: boolean;
}

/**
 * THE TOP PANEL (Ivan, 2026-10-25: "lets put the viz there on the hero ...
 * whether is standard viz or plus viz"): the visualizer, with the song over
 * it and the picture's own keys in its corner.
 *
 * A standard look is drawn here, in the panel. A Plus visualizer is drawn
 * by the layer behind the panel and the transport (`PlayerStage`), so it
 * runs on behind the keys under it; the panel only lays the song over it.
 *
 * The picture no longer takes the whole screen (Ivan, 2026-11-28: "remove
 * the maximizer and the code that makes viz go into full screen").
 */
/** The span a scene's spectrum runs across, edge to edge (`studioWave.ts`). */
const SCENE_SPAN: readonly [number, number] = [20, 20_000];

const PlayerHero = ({
  scene,
  isLoading,
  trouble,
  onRetry,
  onOpenPage,
  hasContributed,
}: IPlayerHeroProps) => {
  const { t } = useTranslation();
  const isPetShown = usePlayerPetShown();
  const viewRef = useRef<HTMLDivElement>(null);
  const songRef = useRef<HTMLDivElement>(null);
  const look = useGraphLook();
  const selectedLookId = useSelectedLookId();
  const sceneChosen = useSelectedSceneLookId();
  const memberScenes = useUsableMemberScenes();
  const memberScene = isMemberLookId(selectedLookId)
    ? memberScenes.find((candidate) => candidate.lookId === selectedLookId)
    : undefined;
  const [box, setBox] = useState({ width: 0, height: 0 });
  // Auto changes the look here too. The graph's toolbar runs the cycle in the
  // full app, and the whole app sleeps behind the player (`App.tsx`'s
  // Activity), effects and their frame loops with it, so with only the
  // graph's the look never moved while the window was the player (Ivan,
  // 2026-10-29: "I toggle auto in the app and in the amp ui is not cycling
  // the viz"). The same interval and holds: the picker open or a scene still
  // loading keep the look where it is.
  useGraphAutoCycle(useGraphAutoCycleSeconds(), false, selectedLookId);
  // A Plus look still on its way has not started its time on screen; once it
  // arrives, the stage holds until its first frame (`PlayerStage`).
  useHoldGraphAutoCycle(isLoading);

  // The song playing, or the last one shown while nothing plays.
  const source = usePlayerSource();
  const remembered = useLastShown();
  const shown = source ?? remembered;
  const library = useLibraryDeck();
  const playlists = usePlaylistDeck();
  useLiveAudioCapture(true);
  const isLibrary = source?.owner === 'library' && library !== undefined;
  const trackId = isLibrary ? library.track?.id : undefined;
  const isFavorite =
    trackId !== undefined && playlists?.isFavorite(trackId) === true;
  const title = shown?.title ?? t('library.nothingPlaying');

  // A standard look's trace, only ever for a standard look: a chosen scene is
  // drawn as itself or its state is shown, never a look in its place.
  const drawnStyle = useDrawnStyleLook();
  const isTrace =
    scene === undefined && !isLoading && sceneChosen === undefined;
  let drawn: 'trace' | 'scene' | 'none' = 'none';
  if (isTrace) {
    drawn = 'trace';
  } else if (scene) {
    drawn = 'scene';
  }
  const grid = usePlayerGrid(look.style, drawn);
  const { paper } = grid;

  // Ctrl+G turns the grid on and off, as on the graph.
  const toggleGrid = useEffectEvent(grid.toggle);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !event.repeat &&
        event.key.toLowerCase() === 'g'
      ) {
        event.preventDefault();
        toggleGrid();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isDrawn = drawn !== 'none';
  useEffect(() => {
    const view = viewRef.current;
    if (!view || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      setBox((previous) =>
        previous.width === width && previous.height === height
          ? previous
          : { width, height },
      );
    });
    observer.observe(view);
    return () => observer.disconnect();
  }, [isDrawn]);

  // The look drawn as the folded line draws it too (`usePlayerTrace`). The
  // keys at the right stand over the drawing, as they always did over the
  // LED walls.
  const {
    curves: traceCurves,
    xScale,
    yScale,
  } = usePlayerTrace(box.width, box.height);
  // A scene's own scales in this box, which is the part of its panel nothing
  // stands over: its spectrum runs the whole width, and its wave stands at
  // the listener's height and position inside its band (`ScenePreview`).
  const sceneRange = scene?.pack.spectrumRange;
  const sceneWave = scene?.wave;
  const levelScale = useMemo(
    () =>
      liveLevelScaleFor({
        gain: yScale,
        ...(sceneRange ? { spectrumRange: sceneRange } : {}),
        liveCurve: sceneWave
          ? {
              heightScale: sceneWave.height,
              verticalPosition: sceneWave.position,
            }
          : traceCurves[traceCurves.length - 1],
        height: box.height,
        marginTop: 0,
      }),
    [yScale, traceCurves, box.height, sceneRange, sceneWave],
  );
  const sceneScale = useMemo(
    () => frequencyScale(box.width, 0, 0, SCENE_SPAN),
    [box.width],
  );
  const hasBox = box.width > 0 && box.height > 0;
  const gridLabel = t(grid.isShown ? 'graph.hide' : 'graph.show', {
    item: t('graph.item.grid'),
  });

  return (
    <section
      className={`player-hero${scene ? ' has-scene' : ''}${
        isTrace && drawnStyle ? ' has-drawing' : ''
      }`}
      aria-label={t('player.deck.aria')}
    >
      {isDrawn && (
        <div className="player-hero__view" ref={viewRef} aria-hidden="true">
          {/* Each look as the full app's graph draws it, on its rules; a
              scene is drawn behind the panel, and here only its rules. */}
          {hasBox && (paper.frequency || paper.level) && (
            <PlayerPaper
              width={box.width}
              height={box.height}
              paper={paper}
              frequency={scene ? sceneScale : xScale}
              level={levelScale}
            />
          )}
          {isTrace && hasBox && (
            <div className="player-hero__trace">
              <GraphTrace
                curves={traceCurves}
                xScale={xScale}
                yScale={yScale}
                width={box.width}
                height={box.height}
                offsetLeft={0}
                offsetTop={0}
                isForeground
                // The song stands where a key would: the picture names
                // nothing over it.
                hasKey={false}
              />
            </div>
          )}
        </div>
      )}
      {trouble && (
        <div className="player-hero__trouble">
          <SceneTroubleState trouble={trouble} onRetry={onRetry} />
        </div>
      )}
      <div className="player-hero__shade" aria-hidden="true" />
      {/* Over the look or the scene, under the song's words and the keys,
          while the sound is being tuned. */}
      <PlayerTuneCurves />
      {/* And Smart correction's curve forming, as the graph draws it, in
          the picture above the song. */}
      <PlayerSmartEqDust songRef={songRef} />
      {/* No name over the picture, here or on the whole screen (Ivan,
          2026-10-25: "remove the indicator so the viz is fully visible",
          "also in fullscreen"): it lay over a scene's own score and title,
          and the look's name is the picker's under the transport. */}
      <div className="player-hero__top">
        {/* The approved amp's keys (Ivan, 2026-10-25): the desk lights,
            which follow a Plus scene and so stand only beside one, and the
            grid, over any look with lines to stand on. A member's scene carries its heart first. No
            window-colour modes: the amp is the Backdrop whenever a Plus
            scene is on ("let's remove colour modes, always backdrop only on
            the amp"). */}
        <span className="player-hero__keys">
          {scene && memberScene && (
            <SceneLikeButton key={memberScene.lookId} scene={memberScene} />
          )}
          {scene && <LightingToggle />}
          {grid.canShow && (
            <button
              type="button"
              className="graph-look-step"
              aria-pressed={grid.isShown}
              aria-label={gridLabel}
              title={`${gridLabel} (Ctrl+G)`}
              onClick={grid.toggle}
            >
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M2.5 2.5h11v11h-11zM2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11" />
              </svg>
            </button>
          )}
        </span>
      </div>
      <div className="player-hero__now" ref={songRef}>
        <span className="player-hero__art">
          <LibraryCoverArt
            src={isLibrary ? undefined : shown?.artworkUrl}
            artId={isLibrary ? library.track?.artId : undefined}
            label={title}
            size="tile"
          />
        </span>
        <span className="player-hero__words">
          {shown && <PlayerSource source={shown} onOpenPage={onOpenPage} />}
          <Marquee text={title} className="player-hero__title" />
          {shown?.subtitle && (
            <span className="player-hero__artist">{shown.subtitle}</span>
          )}
          {shown && <SongSoundChip className="player-hero__sound" />}
          <PlayerReadouts />
        </span>
        {trackId !== undefined && playlists && (
          <button
            type="button"
            className={`player-hero__heart${isFavorite ? ' is-on' : ''}`}
            aria-pressed={isFavorite}
            aria-label={t(
              isFavorite
                ? 'library.playlist.removeFromFavorites'
                : 'library.playlist.addToFavorites',
            )}
            title={t(
              isFavorite
                ? 'library.playlist.removeFromFavorites'
                : 'library.playlist.addToFavorites',
            )}
            onClick={() => playlists.toggleFavorite(trackId)}
          >
            <PlayerIcon name="heart" />
          </button>
        )}
        {/* The pet, sitting beside the song unless the amp's menu hides her
            (Ivan, 2026-11-27, "B"). */}
        {isPetShown && <SupportPetPerched hasContributed={hasContributed} />}
      </div>
    </section>
  );
};

export default PlayerHero;
