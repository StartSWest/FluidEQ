import { useEffect, useState, type RefObject } from 'react';
import type { TLookPackKind } from 'common/lookPack';
import type { IPublicScene } from 'common/publicScenes';
import { resolveSceneName } from 'common/scenePacks';
import Glyph from '../community/Glyph';
import { KIND_GLYPH } from '../store/LookCard';
import { kindKeyOf } from '../store/LookParts';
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

/** A look from the Store, its picture shipped with the app. */
export interface IWallLook {
  id: string;
  kind: TLookPackKind;
  name: string;
  picture: string;
}

/** One place on the wall: a look, or a place a scene fills. */
export type TWallPlace = IWallLook | 'scene';

type TWallKind = TLookPackKind | 'scene';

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
 * A place's class: the lead is larger and drifts (standing still while
 * nobody can see it), and a look's kind sets where its picture is cropped.
 */
const placeClass = (kind: TWallKind, lead: boolean, shown: boolean) =>
  `signed-out__scene is-${kind}${lead ? ` is-lead${shown ? '' : ' is-still'}` : ''}`;

/**
 * The words on a picture: what kind of thing it is, then its name. The kind
 * reads first, so a theme or a knob is never taken for a scene.
 */
function WallCaption({
  kind,
  name,
  spoken = true,
}: {
  kind: TWallKind;
  name: string;
  /** False where the press already says the name (a public scene's button). */
  spoken?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <figcaption aria-hidden={spoken ? undefined : true}>
      <span className="signed-out__kind">
        <Glyph name={kind === 'scene' ? 'looks' : KIND_GLYPH[kind]} />
        {t(kind === 'scene' ? 'lookStore.kind.scene' : kindKeyOf(kind))}
      </span>
      <span className="signed-out__name">{name}</span>
    </figcaption>
  );
}

/**
 * One public scene: its poster, and its clip over it while the pointer or the
 * keyboard is on it. A press is the way in — an account, then the scene.
 */
function PublicTile({
  scene,
  lead,
  shown,
  onOpen,
}: {
  scene: IPublicScene;
  lead: boolean;
  /** The lead's drift stands still while nobody can see the wall. */
  shown: boolean;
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
      className={`${placeClass('scene', lead, shown)}${poster ? '' : ' is-waiting'}`}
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
      <WallCaption kind="scene" name={name} spoken={false} />
    </figure>
  );
}

/** A picture shipped with the app: a look, or a frame of one of our scenes. */
function ShippedTile({
  kind,
  name,
  picture,
  lead,
  shown,
}: {
  kind: TWallKind;
  name: string;
  picture: string;
  lead: boolean;
  shown: boolean;
}) {
  return (
    <figure className={placeClass(kind, lead, shown)}>
      <img src={picture} alt="" />
      <WallCaption kind={kind} name={name} />
    </figure>
  );
}

/**
 * The wall on the Scenes page before signing in: what the Store holds, one
 * picture of each kind, each naming its kind (Ivan, 2026-12-14, the signed-out
 * welcome's option A, "the mixed mosaic with each picture naming its kind").
 * The looks are pictures shipped with the app; a scene's place shows the
 * gallery's most liked public scene, its real poster and the clip of the one
 * the pointer or the keyboard is on (2026-12-01: "public scene pictures and
 * clips for people not signed in"). Where the catalog has fewer, the scene
 * stills shipped with the app fill the rest, never one of the same scene
 * twice; with none at all (offline on a first launch) they are the scenes.
 * Every place is laid out from the first frame, the looks already painted, so
 * the page never moves when the posters arrive.
 */
export default function PublicSceneWall({
  places,
  stills,
  onOpen,
  shownRef,
  shown,
}: {
  /** In reading order; the first is the lead. */
  places: readonly TWallPlace[];
  /** Scene stills for the scene places the catalog leaves empty. */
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
  const sceneCount = places.filter((place) => place === 'scene').length;
  const scenes = usePublicScenes(sceneCount)?.slice(0, sceneCount);
  const listed = new Set(scenes?.map((scene) => scene.sceneId));
  const fill = stills.filter((still) => !listed.has(still.id));
  let sceneAt = 0;
  return (
    <div
      ref={shownRef}
      className="signed-out__wall"
      aria-busy={scenes === undefined ? true : undefined}
    >
      {places.map((place, index) => {
        const lead = index === 0;
        if (place !== 'scene') {
          return (
            <ShippedTile
              key={place.id}
              kind={place.kind}
              name={place.name}
              picture={place.picture}
              lead={lead}
              shown={shown}
            />
          );
        }
        const at = sceneAt;
        sceneAt += 1;
        if (scenes === undefined) {
          return (
            <figure
              // eslint-disable-next-line react/no-array-index-key -- a scene place has no id until the catalog answers; its index is its place
              key={`scene-${index}`}
              className={`${placeClass('scene', lead, shown)} is-waiting`}
            />
          );
        }
        const scene = scenes[at];
        if (scene) {
          return (
            <PublicTile
              key={`${scene.authorId}/${scene.sceneId}`}
              scene={scene}
              lead={lead}
              shown={shown}
              onOpen={onOpen}
            />
          );
        }
        const still = fill[at - scenes.length];
        return still ? (
          <ShippedTile
            key={still.id}
            kind="scene"
            name={still.name}
            picture={still.picture}
            lead={lead}
            shown={shown}
          />
        ) : null;
      })}
    </div>
  );
}
