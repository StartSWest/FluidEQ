import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import type { TranslationKey } from 'common/i18n';
import type { IGalleryScene } from 'common/plusGallery';
import { sceneMakerOf } from 'common/sceneMaker';
import { resolveSceneName, type IScenePack } from 'common/scenePacks';
import type { TGallerySceneFailure } from 'main/ipc/plusGallery';
import { addonsHideSceneReport, rendererAddons } from '../addons';
import Avatar from '../community/Avatar';
import Glyph from '../community/Glyph';
import type { ISceneFrame } from '../graph/sceneGl';
import { isSceneRenderingAvailable } from '../graph/sceneHealth';
import BrandMark from '../icons/BrandMark';
import { useTranslation } from '../utils/I18nContext';
import { setGraphLook } from '../utils/graphStyle';
import { sceneSkyColour } from '../utils/sceneTint';
import { useRememberedSceneSky } from '../utils/sceneTintStore';
import useGalleryLocalScenes from './useGalleryLocalScenes';
import GalleryCard from './GalleryCard';
import { addGalleryScene, useAddingScenes } from './galleryActions';
import {
  categoriesLabel,
  OfficialBadge,
  SceneHeart,
  ScenePicture,
} from './GalleryParts';
import {
  useGalleryList,
  useGalleryScene,
  type TListQuery,
} from './galleryStore';
import {
  FLUIDEQ_MAKER,
  openGalleryPage,
  type IMakerRef,
} from './plusNavigation';
import ReportDialog from './ReportDialog';
import SceneGet, { SceneLockedVeil } from './SceneGet';
import SceneDesktopAction from './SceneDesktopAction';
import SceneInspectButton from './SceneInspectButton';
import GalleryScenePreview from './GalleryScenePreview';
import type { TPreviewTrouble } from './ScenePreview';
import { galleryCameraOf } from './sceneMoveGestures';
import SceneSteps from './SceneSteps';
import StageMoveBadge from './StageMoveBadge';
import SceneTaste from './SceneTaste';
import SceneVersions from './SceneVersions';
import { useKeepsLook, useOwnsLook } from './sceneStore';
import SceneWays from './SceneWays';

/** Cards under "More by": one row on a wide pane, two on a narrow one. */
const MORE_BY = 4;

const PREVIEW_FAILURES: Record<
  Exclude<TGallerySceneFailure, 'not-entitled'> | TPreviewTrouble,
  TranslationKey
> = {
  unavailable: 'plus.scene.unavailable',
  blocked: 'plus.scene.blocked',
  changed: 'plus.scene.changed',
  heavy: 'plus.scene.heavy',
  compile: 'plus.scene.broken',
};

type TPreview =
  | { state: 'loading' }
  | { state: 'ready'; pack: IScenePack }
  | { state: 'failed'; key: TranslationKey }
  /** Not this account's: its published clip, looping (`SceneTaste`). */
  | { state: 'taste'; url: string }
  /**
   * Not this account's: the captured picture and the way to get it — after
   * the clip, or without one when the scene was published before clips.
   */
  | { state: 'locked'; tasted: boolean };

interface IScenePageProps {
  scene: IGalleryScene;
  /** The list it was opened from, for stepping to the next one. */
  from?: TListQuery;
  /** What an add-on opened the page with (`TGalleryPage.context`). */
  context?: unknown;
  me: string | undefined;
  onShowGraph: () => void;
}

/**
 * One published scene: playing, big, on the member's own music, with who made
 * it, how it is liked, Add, and the rest of its maker's work under it.
 *
 * The scene file is downloaded and verified in the main process before a byte
 * of it reaches here, exactly as Add would verify it; the page then plays the
 * pack it was handed and nothing else. Add reuses that same download.
 *
 * An unowned scene never requests its pack: it plays the ten-second clip its
 * maker recorded when publishing, with its captured picture as a fallback. Owners keep the real live scene; the server independently
 * enforces access.
 */
export default function ScenePage({
  scene: opened,
  from: openedFrom,
  context,
  me,
  onShowGraph,
}: IScenePageProps) {
  const { t, locale } = useTranslation();
  const scene = useGalleryScene(opened);
  const owned = useOwnsLook(scene.lookId);
  const keeps = useKeepsLook(scene.lookId);
  const adding = useAddingScenes().has(scene.lookId);
  const localById = useGalleryLocalScenes();
  const local = localById.get(scene.lookId);
  const [preview, setPreview] = useState<TPreview>({ state: 'loading' });
  // The clip has painted a frame, so the picture can step behind it as it
  // does behind a live scene.
  const [clipShown, setClipShown] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reported, setReported] = useState(false);
  // The scene is moving to the demo song, silently, while nothing plays.
  const [demo, setDemo] = useState(false);
  const name = resolveSceneName(scene, locale);
  const own = scene.authorId === me;
  // Who made it decides how it is run (`sceneRules.ts`), and FluidEQ's own
  // collection is not a stranger's. Asked from the author's account alone,
  // every official scene looked like a member's to anyone but its publisher,
  // and the brightness limiter member's scenes then had drew ghosts through
  // Aurora's curtain here and nowhere else in the app.
  const madeBy = sceneMakerOf({ member: !scene.official, own });
  // A helper account's scene is FluidEQ's (premium 0121): its name, mark,
  // badge and page, to its own account too. Still run as the member scene it
  // is underneath (`madeBy` above).
  const byFluidEQ = scene.official === true || scene.fromFluidEQ === true;
  const makerName =
    own && !scene.fromFluidEQ
      ? t('plus.card.byYou')
      : t('plus.card.by', {
          name:
            scene.authorName ?? scene.authorHandle ?? t('plus.card.anonymous'),
        });
  const maker: IMakerRef = scene.fromFluidEQ
    ? FLUIDEQ_MAKER
    : {
        authorId: scene.authorId,
        name: scene.authorName,
        handle: scene.authorHandle,
      };
  const numbers = new Intl.NumberFormat(locale);

  useEffect(() => {
    let cancelled = false;
    setReported(false);
    setPreview({ state: 'loading' });
    setClipShown(false);
    if (!owned) {
      const askClip = window.electron?.ipcRenderer?.galleryClip;
      if (!askClip) {
        setPreview({ state: 'locked', tasted: false });
        return undefined;
      }
      let url: string | undefined;
      askClip(opened.authorId, opened.sceneId, opened.version, opened.updatedAt)
        .then((clip) => {
          if (cancelled) {
            return undefined;
          }
          if (!clip) {
            setPreview({ state: 'locked', tasted: false });
            return undefined;
          }
          url = URL.createObjectURL(
            new Blob([new Uint8Array(clip.bytes)], { type: clip.mimeType }),
          );
          setPreview({ state: 'taste', url });
          return undefined;
        })
        .catch(() => {
          if (!cancelled) {
            setPreview({ state: 'locked', tasted: false });
          }
        });
      return () => {
        cancelled = true;
        if (url) {
          URL.revokeObjectURL(url);
        }
      };
    }
    if (!isSceneRenderingAvailable()) {
      setPreview({ state: 'failed', key: 'plus.scene.cannotDraw' });
      return undefined;
    }
    window.electron?.ipcRenderer
      ?.previewGalleryScene?.(
        opened.authorId,
        opened.sceneId,
        opened.version,
        opened.updatedAt,
      )
      .then((outcome) => {
        if (cancelled) {
          return undefined;
        }
        if (outcome.ok) {
          setPreview({
            state: 'ready',
            pack: outcome.pack,
          });
        } else if (outcome.reason === 'not-entitled') {
          setPreview({ state: 'locked', tasted: false });
        } else {
          setPreview({
            state: 'failed',
            key: PREVIEW_FAILURES[outcome.reason],
          });
        }
        return undefined;
      })
      .catch(() => {
        if (!cancelled) {
          setPreview({ state: 'failed', key: 'plus.scene.unavailable' });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    opened.authorId,
    opened.sceneId,
    opened.version,
    opened.updatedAt,
    owned,
    me,
  ]);

  // The scene playing on the stage, by version, and whether it has drawn a
  // frame yet. Kept by identity so stepping to the next scene starts from its
  // picture again instead of inheriting this one's "live".
  const playing =
    owned && preview.state === 'ready'
      ? `${scene.lookId}@${preview.pack.version}`
      : undefined;
  // The ground this scene waits on, measured the last time anybody watched it.
  const sky = useRememberedSceneSky(scene.lookId);
  const [liveIdentity, setLiveIdentity] = useState<string>();
  const liveRef = useRef<string | undefined>(undefined);
  const live = playing !== undefined && liveIdentity === playing;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  // Called on every frame; state changes once, on the first that shows.
  const markLive = useCallback((frame: ISceneFrame) => {
    const identity = playingRef.current;
    if (frame.fade > 0 && identity && liveRef.current !== identity) {
      liveRef.current = identity;
      setLiveIdentity(identity);
    }
  }, []);

  // "More by" is the maker page's list, FluidEQ's for a helper's scene.
  const makerQuery = useMemo(
    () => ({ sort: 'liked', authorId: maker.authorId }) as const,
    [maker.authorId],
  );
  const moreBy = useGalleryList(makerQuery);
  // Opened from a card: step through that card's list. Opened any other
  // way, through its maker's.
  const from = openedFrom ?? makerQuery;
  const others = useMemo(
    () =>
      moreBy.list.scenes
        .filter((entry) => entry.lookId !== scene.lookId)
        .slice(0, MORE_BY),
    [moreBy.list.scenes, scene.lookId],
  );

  // The pack playing on the stage is the word on its own version; before it
  // is here, and for a scene not yet bought, the listing's or the pack on
  // this computer. A scene that cannot draw promises no gestures.
  const camera =
    preview.state === 'ready'
      ? preview.pack.camera
      : galleryCameraOf(scene, local);
  const current = local !== undefined && local.version >= scene.version;
  // The heading it sits under in the look picker. FluidEQ's own scenes are
  // Plus looks, not member scenes, and were being sent to "Made by members".
  let inLooksKey: TranslationKey = 'plus.scene.inLooks';
  if (scene.official) {
    inLooksKey = 'plus.scene.inLooksPlus';
  } else if (own) {
    inLooksKey = 'plus.scene.inLooksOwn';
  }
  let primary = (
    <button
      type="button"
      className={`button small${adding ? ' is-running' : ''}`}
      aria-busy={adding}
      disabled={adding || preview.state === 'failed'}
      onClick={() => {
        addGalleryScene(scene, name).catch(() => undefined);
      }}
    >
      {local ? t('plus.scene.update') : t('plus.scene.add')}
    </button>
  );
  if (!owned) {
    primary = <SceneGet scene={scene} name={name} className="button small" />;
  } else if (current) {
    primary = (
      <button
        type="button"
        className="button small"
        disabled={adding || preview.state !== 'ready'}
        aria-busy={adding}
        onClick={() => {
          addGalleryScene(scene, name)
            .then((ok) => {
              if (ok) {
                setGraphLook(local.lookId);
                onShowGraph();
              }
              return undefined;
            })
            .catch(() => undefined);
        }}
      >
        {t('plus.scene.play')}
      </button>
    );
  }

  return (
    <div className="gallery-page gallery-scene">
      <div className="gallery-scene__main">
        <div className="gallery-preview">
          {/* THE SCENE'S OWN GROUND, under everything and never faded.
              The colour measured for the window's tint, darkened to a ground,
              which is what the graph has waited on for a while; a scene nobody
              has watched yet waits on black, which is what every scene is
              drawn against. It is opaque on purpose: the window is
              transparent to its backdrop material, so a stage with nothing of
              its own underneath is the desktop's colour for any frame in
              which neither the picture nor the canvas paints. */}
          <div
            className="gallery-preview__ground"
            style={
              sky
                ? ({ '--scene-sky': sceneSkyColour(sky) } as CSSProperties)
                : undefined
            }
            aria-hidden="true"
          />
          {/* The scene's picture while it comes down and is built, over that
              ground and under its canvas, and crossed over to the scene
              rather than swapped for it: a card's framing is not this band's,
              so Neon City's buildings sit lower in the picture than in the
              scene and a hard swap makes them jump. */}
          <ScenePicture
            scene={scene}
            className={`gallery-preview__still${
              live || (preview.state === 'taste' && clipShown)
                ? ' is-behind'
                : ''
            }`}
          />
          {preview.state === 'taste' && (
            <SceneTaste
              url={preview.url}
              onShown={() => setClipShown(true)}
              onOver={() => setPreview({ state: 'locked', tasted: false })}
            />
          )}
          {owned && preview.state === 'ready' && (
            <GalleryScenePreview
              identity={playing ?? ''}
              madeBy={madeBy}
              pack={preview.pack}
              look={{ lookId: scene.lookId }}
              label={t(demo ? 'plus.scene.demoSong' : 'plus.scene.playing')}
              onDemo={setDemo}
              onTrouble={(trouble) =>
                setPreview({ state: 'failed', key: PREVIEW_FAILURES[trouble] })
              }
              onDrawn={markLive}
            />
          )}
          {/* ONE wait, from the first byte to the first frame.
              It was two: a ring with a download arrow while the scene came
              down, and then a second ring with the visualizer's mark while
              it was built. Two elements in two places in the tree, so the
              handover unmounted one and mounted the other — the ring
              restarted, the words changed, and on a scene already on the
              computer the whole thing was a blink (Ivan, 2026-09-20: "it
              will download and run it in the single spinner no flashing").
              One element now, mounted from the moment a scene is asked for
              and faded out once it draws, so nothing on screen changes at
              the handover. What stops it flashing on a fast scene is in
              `Gallery.scss`: it starts invisible and only begins to appear
              once the wait has gone on long enough to be worth saying. */}
          {(preview.state === 'loading' ||
            preview.state === 'taste' ||
            playing !== undefined) && (
            <span
              className={`gallery-preview__veil gallery-preview__wait${
                live || clipShown ? ' is-done' : ''
              }`}
              role="status"
              aria-live="polite"
            >
              <span className="gallery-preview__wait-mark" aria-hidden="true">
                <Glyph name="looks" />
              </span>
              <span className="gallery-preview__wait-title">
                {t('plus.scene.loading')}
              </span>
              <span className="gallery-preview__wait-name">{name}</span>
            </span>
          )}
          {preview.state === 'ready' && live && (
            <span className="gallery-preview__tag">
              <span className="gallery-preview__live" aria-hidden="true" />
              {t(demo ? 'plus.scene.demoSong' : 'plus.scene.playing')}
            </span>
          )}
          {preview.state === 'failed' && (
            <span
              className="gallery-preview__veil gallery-preview__veil--failed"
              role="alert"
            >
              {t(preview.key)}
            </span>
          )}
          <SceneSteps scene={scene} from={from} paused={reporting} />
          {preview.state === 'locked' && (
            <SceneLockedVeil
              scene={scene}
              name={name}
              tasted={preview.tasted}
            />
          )}
          {/* Over every veil, the locked one too: what the scene can do is
              the thing to know before buying it. */}
          {camera && preview.state !== 'failed' && (
            <StageMoveBadge limits={camera} />
          )}
        </div>
      </div>

      <aside className="gallery-scene__info">
        <header className="gallery-scene__head">
          <span className="eyebrow gallery-scene__kicker">
            {categoriesLabel(t, scene)}
          </span>
          <h3 className="gallery-scene__name">{name}</h3>
          <div className="gallery-scene__byline">
            <button
              type="button"
              className="gallery-scene__maker"
              onClick={() => openGalleryPage({ kind: 'maker', maker })}
            >
              {byFluidEQ ? (
                <BrandMark className="gallery-scene__brand" />
              ) : (
                <Avatar
                  handle={scene.authorHandle ?? scene.authorId}
                  displayName={scene.authorName ?? undefined}
                />
              )}
              <span className="gallery-scene__maker-name">{makerName}</span>
            </button>
            {byFluidEQ && <OfficialBadge />}
          </div>
        </header>

        {rendererAddons().map(
          ({ name: addon, SceneHeadExtras }) =>
            SceneHeadExtras && (
              <SceneHeadExtras
                key={addon}
                scene={scene}
                name={name}
                context={context}
              />
            ),
        )}

        <SceneVersions
          scene={scene}
          mayKeep={owned && !own}
          inLooks={local?.version}
          onNewerVersion={moreBy.reload}
        />

        {/* FluidEQ's own scenes are liked like any other (server 0048), but
            what adds them is the pack store, which counts nobody: their adds
            would only ever read 0, so the line saying what one costs stands
            in that figure's place. */}
        <dl
          className={`gallery-figures${scene.official ? ' gallery-figures--two' : ''}`}
        >
          <div>
            <dt>{t('plus.scene.likes')}</dt>
            <dd>{numbers.format(scene.likes)}</dd>
          </div>
          <div>
            <dt>{t('plus.scene.week')}</dt>
            <dd>{numbers.format(scene.likesWeek)}</dd>
          </div>
          {!scene.official && (
            <div>
              <dt>{t('plus.scene.adds')}</dt>
              <dd>{numbers.format(scene.adds)}</dd>
            </div>
          )}
        </dl>
        <SceneWays
          scene={scene}
          name={name}
          owned={owned}
          keeps={keeps}
          primary={primary}
          heart={
            <SceneHeart
              scene={scene}
              name={name}
              own={own}
              className="gallery-like--large"
            />
          }
          desktop={
            <SceneDesktopAction
              scene={scene}
              name={name}
              current={current}
              unavailable={preview.state === 'failed'}
            />
          }
        />
        {current && (
          <p className="gallery-scene__have">
            <Glyph name="shield" />
            {t(inLooksKey)}
          </p>
        )}
        {scene.official && owned && (
          <SceneInspectButton sceneId={scene.sceneId} />
        )}
        {rendererAddons().map(
          ({ name: addon, SceneActionExtras }) =>
            SceneActionExtras && (
              <SceneActionExtras
                key={addon}
                scene={scene}
                name={name}
                context={context}
              />
            ),
        )}
        <footer className="gallery-scene__foot">
          <p className="gallery-fine">
            {t(byFluidEQ ? 'store.official.fine' : 'store.scene.fine')}
          </p>
          {/* Not on a page an add-on opened to deal with its reports. */}
          {!own && !byFluidEQ && !addonsHideSceneReport(context) && (
            <button
              type="button"
              className="gallery-scene__report"
              disabled={reported}
              onClick={() => setReporting(true)}
            >
              <Glyph name="report" />
              {reported ? t('plus.scene.reported') : t('plus.scene.report')}
            </button>
          )}
        </footer>
      </aside>

      {others.length > 0 && (
        <section className="gallery-scene__more">
          {/* The Library's section heading: the name, then a rule that fades
              out across the page, in place of a line over the whole row. */}
          <h4 className="library-section gallery-section-title">
            <span className="library-section__label">
              {own
                ? t('plus.scene.moreByYou')
                : t('plus.scene.moreBy', {
                    name:
                      scene.authorName ??
                      scene.authorHandle ??
                      t('plus.card.anonymous'),
                  })}
            </span>
            <span className="library-section__rule" aria-hidden="true" />
          </h4>
          <div className="gallery-grid gallery-grid--row">
            {others.map((entry) => (
              <GalleryCard
                key={entry.lookId}
                scene={entry}
                me={me}
                local={localById.get(entry.lookId)}
                onOpen={(next) =>
                  openGalleryPage({
                    kind: 'scene',
                    scene: next,
                    from: makerQuery,
                  })
                }
              />
            ))}
          </div>
        </section>
      )}

      {reporting && !scene.official && (
        <ReportDialog
          scene={scene}
          name={name}
          onClose={(sent) => {
            setReporting(false);
            if (sent) {
              setReported(true);
            }
          }}
        />
      )}
    </div>
  );
}
