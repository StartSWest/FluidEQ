/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useRef, useState } from 'react';
import { isMemberLookId } from 'common/memberScenes';
import {
  memberVersionWouldNotBuild,
  playerLookWouldNotBuild,
} from '../graph/lookRecovery';
import { refuseLook, retryLook, useLookRefusal } from '../graph/lookRefusal';
import { useSceneTrouble } from '../graph/sceneTrouble';
import type { TPreviewTrouble } from '../plus/ScenePreview';
import { useSelectedSceneLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import FoldStrip from './FoldStrip';
import FoldTrace from './FoldTrace';
import { usePlayerBlur } from './playerBlur';
import PlayerDock from './PlayerDock';
import PlayerFoot from './PlayerFoot';
import PlayerHeightGrip from './PlayerHeightGrip';
import PlayerHero from './PlayerHero';
import PlayerQueue from './PlayerQueue';
import PlayerSheet from './PlayerSheet';
import PlayerSound from './PlayerSound';
import PlayerStage from './PlayerStage';
import PlayerTitleStrip, { type TPlayerPage } from './PlayerTitleStrip';
import {
  usePlayerFold,
  usePlayerShelfOpen,
  usePlayerSound,
} from './playerLayout';
import useAmpGround from './useAmpGround';
import useGraphScenePack from './useGraphScenePack';
import usePlayerHeightFloor from './usePlayerHeightFloor';
import { BACKDROP_VEIL_OFF, useBackdropVeil } from '../utils/backdropVeil';
import useIsBackdrop from '../utils/useIsBackdrop';
import PlayerIcon from './PlayerIcon';
import useMusicDrop from './useMusicDrop';

/**
 * THE AMP (Ivan, 2026-10-25: "lets do an unified amp ui so we only have one
 * mode"): one column, the same in every window colour, and one width.
 *
 * The visualizer is the panel at the top, with the song over it — a standard
 * look drawn in the panel, a Plus visualizer drawn behind the panel and the
 * transport under it, and in the Backdrop behind the whole amp
 * (`PlayerStage`). Under them the sound, folding to its header, then what
 * plays next and the playlists in whatever room is left, folding to their
 * tabs, and the foot.
 *
 * THE WINDOW'S HEIGHT IS THE LISTENER'S, NOTHING INSIDE MOVES IT, AND
 * NOTHING SCROLLS BUT THE QUEUE'S OWN LIST (Ivan, 2026-10-25: "it cannot
 * change app height", "we need a way to avoid scroll on the full amp ui").
 * The column shares the room out (`.player-body`): the sound keeps its own
 * height, the queue its least, the picture takes what it would like down to
 * its least, and the queue the rest — or the picture, with the queue folded.
 * The window may not be dragged shorter than all of that with the sound open
 * (`usePlayerHeightFloor`). Folded to one line, with the visualizer still
 * moving behind it: a Plus visualizer, or a standard look drawn faintly
 * (`FoldTrace`).
 */
const PlayerAmp = ({
  onOpenPage,
  hasContributed,
}: {
  onOpenPage: (page: TPlayerPage) => void;
  hasContributed: boolean;
}) => {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const { isFolded, fold, unfold } = usePlayerFold(rootRef);
  const { isShelfOpen } = usePlayerShelfOpen();
  const { sound } = usePlayerSound();
  // The top panel itself, held as state: the Backdrop's stage stands before
  // it on the page and frames the scene to it, so it has to hear when the
  // panel arrives (`PlayerStage`).
  const [topPanel, setTopPanel] = useState<HTMLDivElement | null>(null);
  // One load of the graph's Plus visualizer for the whole amp, folded or not:
  // it keeps moving behind the folded line.
  const scene = useGraphScenePack();
  // The scene that failed here. Its state stands in its place until it plays
  // again - a better copy, or Try again - never a standard look (Ivan,
  // 2026-11-14: "only the full scene can show, always").
  const [troubled, setTroubled] = useState<string>();
  const drawn =
    scene.state === 'ready' && scene.identity !== troubled ? scene : undefined;
  const onTrouble = useCallback(
    (trouble: TPreviewTrouble) => {
      if (scene.state !== 'ready') {
        return;
      }
      setTroubled(scene.identity);
      // A better copy, which draws here by itself, or the graph's word on
      // why (`lookRecovery.ts`); anything else is said as it is.
      if (trouble === 'compile') {
        playerLookWouldNotBuild(scene.lookId, scene.pack.names).catch(
          () => undefined,
        );
      } else {
        refuseLook(scene.lookId, scene.pack.names, trouble);
      }
    },
    [scene],
  );
  const sceneChosen = useSelectedSceneLookId();
  const graphTrouble = useSceneTrouble();
  const refusal = useLookRefusal();
  let trouble = graphTrouble;
  if (!trouble && scene.state === 'ready' && scene.identity === troubled) {
    trouble = {
      lookId: scene.lookId,
      names: scene.pack.names,
      swatch: scene.pack.swatch,
      // Said once the graph has a word for it; a compile looked into first.
      reason: refusal?.lookId === scene.lookId ? refusal.reason : 'waiting',
    };
  }
  const onRetry = useCallback((retried: string) => {
    setTroubled(undefined);
    retryLook(retried);
  }, []);
  const lookId = scene.state === 'ready' ? scene.lookId : undefined;
  const onVersionFailed = useCallback(() => {
    if (lookId !== undefined && isMemberLookId(lookId)) {
      memberVersionWouldNotBuild(lookId).catch(() => undefined);
    }
  }, [lookId]);
  usePlayerHeightFloor(rootRef, isFolded, sound.face);
  const drop = useMusicDrop();
  // What the worn theme's drawing has drawn in the place of the player's own.
  const [taken, setTaken] = useState<readonly string[]>([]);
  // THE BACKDROP: the window colours that put the visualizer behind the
  // whole window. The scene is still framed in the top part, as in every
  // mode, and the rest of the window is more of the same scene, header and
  // all (`PlayerStage`, as the full app's Backdrop keeps the graph its
  // panel), under panes of glass at the strength Transparency leaves them
  // (Ivan, 2026-10-25: "backdrop is not really showing the viz on the rest of
  // the app", "the app is too opaque", "the scenes need to display on the
  // top part, they just complete the rest of the content down"). In every
  // other mode a Plus visualizer is the top panel's, spreading faintly down
  // the panes under it.
  const isBackdrop = useIsBackdrop() && drawn !== undefined;
  // Transparency 0: the picture is the top part's alone, and everything from
  // the transport down is solid.
  const isSolid = useBackdropVeil() >= BACKDROP_VEIL_OFF;
  // THE INK IS THE GROUND'S (`ampGround.ts`): the glass over a dark scene
  // holds the whole window on its dark side whatever the Brightness, and a
  // dark picture behind the song's words alone turns those words light.
  const { ground, onPicture } = useAmpGround({
    identity: isBackdrop ? drawn?.identity : undefined,
    lookId: isBackdrop ? drawn?.lookId : undefined,
    isFolded,
  });
  // The panes' frost, drawn by the scene under them; at Transparency 0 they
  // are solid and there is nothing to frost.
  const blur = usePlayerBlur();
  const frostPx = isBackdrop && !isSolid ? blur : 0;

  // Focus inside the player, so the keys typed there are the player's: a
  // press on something that takes no focus of its own lands on the player.
  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, [isFolded]);

  return (
    <div
      ref={rootRef}
      className={`mini-player${isFolded ? ' is-folded' : ''}${
        drawn ? ' has-scene' : ''
      }${isBackdrop ? ' is-backdrop' : ''}${
        isBackdrop && isSolid ? ' is-solid' : ''
      }${isShelfOpen ? '' : ' is-shelf-folded'}`}
      data-words-ground={ground?.words === 'dark' ? 'dark' : undefined}
      data-drawn={taken.length > 0 ? taken.join(' ') : undefined}
      tabIndex={-1}
      role="region"
      aria-label={t('player.aria')}
      onDragOver={drop.onDragOver}
      onDragLeave={drop.onDragLeave}
      onDrop={drop.onDrop}
    >
      {/* Behind everything: the theme's own window, made small. */}
      {!isBackdrop && <PlayerSheet isFolded={isFolded} onDrawn={setTaken} />}
      {isFolded ? (
        <>
          <PlayerStage
            scene={drawn}
            onTrouble={onTrouble}
            onVersionFailed={onVersionFailed}
            onPicture={onPicture}
            frostPx={frostPx}
          />
          {/* A standard look behind the line, as a scene is behind it; none
              while a scene is on its way, as the top panel draws none, and
              never one standing in for a chosen scene. */}
          {drawn === undefined &&
            scene.state !== 'loading' &&
            sceneChosen === undefined && <FoldTrace />}
          <FoldStrip onUnfold={unfold} hasContributed={hasContributed} />
        </>
      ) : (
        <>
          {isBackdrop && (
            <PlayerStage
              scene={drawn}
              onTrouble={onTrouble}
              onVersionFailed={onVersionFailed}
              panel={topPanel}
              onPicture={onPicture}
              frostPx={frostPx}
            />
          )}
          <PlayerTitleStrip onFold={fold} onOpenPage={onOpenPage} />
          <div className="player-body">
            <div className="player-top" ref={setTopPanel}>
              {!isBackdrop && (
                <PlayerStage
                  scene={drawn}
                  onTrouble={onTrouble}
                  onVersionFailed={onVersionFailed}
                />
              )}
              <PlayerHero
                scene={drawn}
                isLoading={scene.state === 'loading'}
                trouble={trouble}
                onRetry={onRetry}
                onOpenPage={onOpenPage}
                hasContributed={hasContributed}
              />
              <PlayerDock />
            </div>
            <PlayerSound onOpenPage={onOpenPage} />
            <PlayerQueue
              onOpenLibrary={() => onOpenPage('library')}
              musicDrop={drop}
            />
          </div>
          <PlayerFoot />
          <PlayerHeightGrip edge="top" />
          <PlayerHeightGrip edge="bottom" />
          {/* Over the amp rather than in its flow: a message that pushed
              anything down would move it out from under the pointer that is
              about to let go. */}
          {drop.isOver && drop.dropAt === undefined && (
            <div className="player-drop" aria-hidden="true">
              <PlayerIcon name="queue" />
              <span>{t('player.queue.drop')}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PlayerAmp;
