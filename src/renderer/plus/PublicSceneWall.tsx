import { useEffect, useState, type RefObject } from 'react';
import type { IPublicScene } from 'common/publicScenes';
import { resolveSceneName } from 'common/scenePacks';
import { useTranslation } from '../utils/I18nContext';
import { useOnePlaying, useTileAttention } from '../utils/onePlaying';
import useReducedMotion from '../utils/useReducedMotion';
import SceneClip from './SceneClip';

/** A shipped still: a frame of one of FluidEQ's own scenes, by its pack id. */
export interface IWallStill {
  id: string;
  name: string;
  picture: string;
}

const bridge = () => window.electron?.ipcRenderer;

/**
 * The scenes the wall shows, from the gallery's public catalog: undefined
 * while asked, then the list — empty when there is none to be had (offline
 * before any catalog, or no public copies yet), in which case the shipped
 * stills stand in.
 */
const usePublicScenes = (count: number): IPublicScene[] | undefined => {
  const [scenes, setScenes] = useState<IPublicScene[]>();
  useEffect(() => {
    let cancelled = false;
    const ask = bridge()?.publicScenes;
    if (!ask) {
      setScenes([]);
      return undefined;
    }
    ask(count)
      .then((listed) => {
        if (!cancelled) {
          setScenes(listed);
        }
        return undefined;
      })
      .catch(() => {
        if (!cancelled) {
          setScenes([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [count]);
  return scenes;
};

/** A scene's public poster as a data URL, once it arrives. */
const usePoster = (scene: IPublicScene): string | undefined => {
  const [poster, setPoster] = useState<string>();
  const { authorId, sceneId } = scene;
  useEffect(() => {
    let cancelled = false;
    setPoster(undefined);
    bridge()
      ?.publicScenePoster?.(authorId, sceneId)
      .then((url) => {
        if (!cancelled) {
          setPoster(url);
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authorId, sceneId]);
  return poster;
};

/**
 * The scene's public clip as an object URL while this tile is the one that
 * plays (`onePlaying.ts`) and motion is welcome; asked only then, used only
 * if still wanted when it lands, and revoked the moment it is not — the same
 * rules as a gallery card's clip (`cardClip.ts`).
 */
const usePublicClip = (
  scene: IPublicScene,
  active: boolean,
): string | undefined => {
  const [url, setUrl] = useState<string>();
  const reduced = useReducedMotion();
  const { authorId, sceneId, hasClip } = scene;
  useEffect(() => {
    const ask = bridge()?.publicSceneClip;
    if (!active || !hasClip || reduced || !ask) {
      return undefined;
    }
    let cancelled = false;
    let made: string | undefined;
    ask(authorId, sceneId)
      .then((clip) => {
        if (!clip || cancelled) {
          return undefined;
        }
        made = URL.createObjectURL(
          new Blob([new Uint8Array(clip.bytes)], { type: clip.mimeType }),
        );
        setUrl(made);
        return undefined;
      })
      // No clip now: the poster stays, and a later hover asks again.
      .catch(() => undefined);
    return () => {
      cancelled = true;
      setUrl(undefined);
      if (made) {
        URL.revokeObjectURL(made);
      }
    };
  }, [active, hasClip, reduced, authorId, sceneId]);
  return url;
};

/**
 * One public scene: its poster, and its clip over it while the pointer or the
 * keyboard is on it. A press is the way in — an account, then the scene.
 */
function PublicTile({
  scene,
  lead,
  still,
  onOpen,
}: {
  scene: IPublicScene;
  lead: boolean;
  /** The lead's drift stands still while nobody can see the wall. */
  still: boolean;
  onOpen: () => void;
}) {
  const { t, locale } = useTranslation();
  const name = resolveSceneName(scene, locale);
  const poster = usePoster(scene);
  const { attention, handlers } = useTileAttention();
  const playing = useOnePlaying(attention && scene.hasClip);
  const clip = usePublicClip(scene, playing);
  return (
    <figure
      className={`signed-out__scene${lead ? ` is-lead${still ? ' is-still' : ''}` : ''}${poster ? '' : ' is-waiting'}`}
      onPointerEnter={handlers.onPointerEnter}
      onPointerLeave={handlers.onPointerLeave}
    >
      <button
        type="button"
        className="signed-out__scene-open"
        aria-label={t('plus.signedOut.sceneGet', { name })}
        onClick={onOpen}
        onFocus={handlers.onFocus}
        onBlur={handlers.onBlur}
      >
        {poster && <img src={poster} alt="" draggable={false} />}
        {clip && <SceneClip url={clip} className="signed-out__scene-clip" />}
      </button>
      <figcaption aria-hidden="true">{name}</figcaption>
    </figure>
  );
}

/**
 * The wall of six scenes on the Scenes page before signing in (Ivan,
 * 2026-12-01: "public scene pictures and clips for people not signed in"):
 * the gallery's most liked scenes, their real posters, and the clip of the
 * one the pointer or the keyboard is on. Where the catalog has fewer, the
 * stills shipped with the app fill the rest, never one of the same scene
 * twice; with none at all (offline on a first launch) the wall is the stills
 * it always was. The six places are laid out from the first frame, so the
 * page never moves when the posters arrive.
 */
export default function PublicSceneWall({
  stills,
  onOpen,
  shownRef,
  shown,
}: {
  stills: readonly IWallStill[];
  onOpen: () => void;
  /**
   * Put on the wall itself, the one element that stays from the first frame
   * (`useShown` observes what it is mounted on): whether the wall is seen
   * is whether the lead is.
   */
  shownRef: RefObject<HTMLDivElement | null>;
  shown: boolean;
}) {
  const scenes = usePublicScenes(stills.length);
  if (scenes === undefined) {
    return (
      <div ref={shownRef} className="signed-out__wall" aria-busy="true">
        {stills.map((still, index) => (
          <figure
            key={still.id}
            className={`signed-out__scene is-waiting${index === 0 ? ' is-lead' : ''}`}
          />
        ))}
      </div>
    );
  }
  const listed = new Set(scenes.map((scene) => scene.sceneId));
  const fill = stills
    .filter((still) => !listed.has(still.id))
    .slice(0, Math.max(0, stills.length - scenes.length));
  return (
    <div ref={shownRef} className="signed-out__wall">
      {scenes.map((scene, index) => (
        <PublicTile
          key={`${scene.authorId}/${scene.sceneId}`}
          scene={scene}
          lead={index === 0}
          still={!shown}
          onOpen={onOpen}
        />
      ))}
      {fill.map((still, index) => {
        const lead = scenes.length === 0 && index === 0;
        return (
          <figure
            key={still.id}
            className={`signed-out__scene${lead ? ` is-lead${shown ? '' : ' is-still'}` : ''}`}
          >
            <img src={still.picture} alt="" />
            <figcaption>{still.name}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
