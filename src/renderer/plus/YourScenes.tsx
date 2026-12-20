import { useCallback, useEffect, useRef, useState } from 'react';
import { memberLookId } from 'common/memberScenes';
import { FLUIDEQ_CREATOR_ID, type IPublishedScene } from 'common/plusGallery';
import type { ISceneSubmission } from 'common/plusReview';
import { premiumLookId, resolveSceneName } from 'common/scenePacks';
import { requestAccountPanel } from '../account/accountPanel';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import { setGalleryNotice } from './galleryActions';
import GalleryListNotice from './GalleryListNotice';
import { markGalleryStale } from './galleryStore';
import { categoriesLabel, ScenePicture } from './GalleryParts';
import {
  isSubmissionOf,
  loadMyScenes,
  publicationId,
  sentOnly,
  submissionId,
  suggestionFor,
  type TMine,
} from './myScenes';
import { rememberMyScenes } from './myScenesCount';
import { openPlusPlace } from './plusNavigation';
import ReviewSuggestion from './ReviewSuggestion';
import SubmittedSceneRow, { ReviewState } from './SubmittedSceneRow';
import '../styles/Review.scss';

interface IYourScenesProps {
  me: string | undefined;
}

/**
 * The scenes this member has published: how each is doing, and the way to
 * take it down. Works with or without Plus — a membership that ended must
 * still be able to take its work out of the gallery.
 *
 * Publishing and updating happen in the Studio, from the project itself,
 * which is the only place the scene's files are.
 */
function YourScenesList({ me }: IYourScenesProps) {
  const { t, locale } = useTranslation();
  const [mine, setMine] = useState<TMine>({ state: 'loading' });
  const [confirming, setConfirming] = useState<string>();
  const [working, setWorking] = useState<string>();
  const generation = useRef(0);
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const numbers = new Intl.NumberFormat(locale);

  const load = useCallback(() => {
    generation.current += 1;
    const request = generation.current;
    if (!me) {
      setMine({ state: 'failed', key: 'plus.gallery.error.signedOut' });
      return;
    }
    setMine({ state: 'loading' });
    loadMyScenes()
      .then((next) => {
        if (generation.current === request) {
          setMine(next);
        }
        return undefined;
      })
      .catch(() => {
        if (generation.current === request) {
          setMine({ state: 'failed', key: 'plus.gallery.error.offline' });
        }
      });
  }, [me]);

  useEffect(() => {
    load();
    return () => {
      generation.current += 1;
    };
  }, [load]);

  // The gallery's "Your scenes" button counts these same rows.
  useEffect(() => {
    if (me) {
      rememberMyScenes(me, mine);
    }
  }, [me, mine]);

  // Said through the gallery's own line, which is shown under the gallery's
  // head: a scene taken down from far down this list answered at the top of
  // the list, out of sight.
  const unpublish = (scene: IPublishedScene, name: string) => {
    setWorking(publicationId(scene));
    setGalleryNotice(undefined);
    window.electron?.ipcRenderer
      ?.unpublishScene?.(publicationId(scene))
      .then((outcome) => {
        setWorking(undefined);
        setConfirming(undefined);
        if (!outcome.ok) {
          setGalleryNotice({ ok: false, key: 'plus.mine.failed' });
          return undefined;
        }
        setGalleryNotice({
          ok: true,
          key: 'plus.mine.unpublished',
          vars: { name },
        });
        setMine((current) =>
          current.state === 'ready'
            ? {
                state: 'ready',
                scenes: current.scenes.filter(
                  (entry) => publicationId(entry) !== publicationId(scene),
                ),
                // Taking a scene down takes down what it had waiting too,
                // FluidEQ's own included since server 0165.
                sent: current.sent.filter(
                  (entry) => !isSubmissionOf(scene, entry),
                ),
              }
            : current,
        );
        markGalleryStale();
        return undefined;
      })
      .catch(() => {
        setWorking(undefined);
        setGalleryNotice({ ok: false, key: 'plus.mine.failed' });
      });
  };

  // A scene that was only ever waiting, or was not approved, taken back by
  // the same press that takes a published one down: the server removes what
  // waits along with anything published. One of FluidEQ's own goes by its
  // look id, or the server looks in the sender's own folder, finds nothing
  // and still answers ok.
  const withdraw = (submission: ISceneSubmission, name: string) => {
    const id = submissionId(submission);
    setWorking(id);
    setGalleryNotice(undefined);
    window.electron?.ipcRenderer
      ?.unpublishScene?.(id)
      .then((outcome) => {
        setWorking(undefined);
        setConfirming(undefined);
        if (!outcome.ok) {
          setGalleryNotice({ ok: false, key: 'plus.mine.failed' });
          return undefined;
        }
        setGalleryNotice({ ok: true, key: 'review.withdrawn', vars: { name } });
        setMine((current) =>
          current.state === 'ready'
            ? {
                ...current,
                sent: current.sent.filter(
                  (entry) => submissionId(entry) !== id,
                ),
              }
            : current,
        );
        return undefined;
      })
      .catch(() => {
        setWorking(undefined);
        setGalleryNotice({ ok: false, key: 'plus.mine.failed' });
      });
  };

  // What was sent for review and is not in the gallery at all, and for a
  // scene that is, what became of its newest version.
  const sentBefore =
    mine.state === 'ready' ? sentOnly(mine.scenes, mine.sent) : [];
  const sentFor = (scene: IPublishedScene) =>
    mine.state === 'ready'
      ? mine.sent.find(
          (entry) =>
            isSubmissionOf(scene, entry) &&
            entry.state !== 'approved' &&
            entry.version > scene.version,
        )
      : undefined;

  return (
    <div className="gallery-page gallery-mine">
      <div className="gallery-mine__intro">
        <p className="gallery-fine">{t('plus.mine.hint')}</p>
        <button
          type="button"
          className="button small subtle"
          onClick={() => openPlusPlace('studio')}
        >
          <Glyph name="studio" />
          {t('plus.mine.openStudio')}
        </button>
      </div>

      {mine.state === 'failed' &&
        (mine.key === 'plus.gallery.error.signedOut' ? (
          <div className="gallery-alert" role="alert">
            <span>{t(mine.key)}</span>
            <button
              type="button"
              className="button small subtle"
              onClick={() => requestAccountPanel()}
            >
              {t('account.signIn')}
            </button>
          </div>
        ) : (
          <GalleryListNotice text={t(mine.key)} onRetry={load} />
        ))}

      {mine.state === 'loading' && (
        <div
          className="gallery-rows"
          role="status"
          aria-label={t('plus.gallery.loading')}
        >
          {/* The row's own parts, in its own classes, so a placeholder is the
              row it stands for in the wide layout and in the stacked one: a
              fixed 84 px stood in for rows of 85, and for much taller ones
              where the numbers and buttons go under the name. */}
          {[0, 1].map((index) => (
            <div
              key={index}
              className="gallery-row gallery-row--skeleton"
              aria-hidden="true"
            >
              <span className="gallery-picture gallery-picture--loading gallery-row__picture" />
              <span className="gallery-row__text">
                {/* The real row's name line, the suggestion tag's home
                    (`ReviewSuggestion`), so the placeholder is that row. */}
                <span className="review-row__name-line">
                  <span className="gallery-row__name">
                    <span className="gallery-ghost-bar" />
                  </span>
                </span>
                <span className="gallery-row__meta">
                  <span className="gallery-ghost-bar gallery-ghost-bar--short" />
                </span>
              </span>
              <dl className="gallery-row__numbers">
                {[0, 1].map((number) => (
                  <div key={number}>
                    <dt>
                      <span className="gallery-ghost-bar" />
                    </dt>
                    <dd>
                      <span className="gallery-ghost-bar gallery-ghost-bar--short" />
                    </dd>
                  </div>
                ))}
              </dl>
              <span className="gallery-row__actions">
                <span className="button small subtle gallery-ghost-control" />
              </span>
            </div>
          ))}
        </div>
      )}

      {mine.state === 'ready' &&
        mine.scenes.length === 0 &&
        sentBefore.length === 0 && (
          <div className="community__empty gallery-empty">
            <span className="community__empty-mark" aria-hidden="true">
              <Glyph name="upload" />
            </span>
            <p className="community__empty-title">{t('plus.mine.empty')}</p>
          </div>
        )}

      {mine.state === 'ready' &&
        (mine.scenes.length > 0 || sentBefore.length > 0) && (
          <ul className="gallery-rows">
            {me &&
              sentBefore.map((submission) => {
                const id = submissionId(submission);
                return (
                  <SubmittedSceneRow
                    key={`sent:${id}`}
                    submission={submission}
                    me={me}
                    busy={working === id}
                    confirming={confirming === `sent:${id}`}
                    onConfirm={(next) =>
                      setConfirming(next ? `sent:${id}` : undefined)
                    }
                    onWithdraw={() =>
                      withdraw(submission, resolveSceneName(submission, locale))
                    }
                  />
                );
              })}
            {mine.scenes.map((scene) => {
              const sent = sentFor(scene);
              const suggestion = suggestionFor(scene, mine.sent);
              const name = resolveSceneName(scene, locale);
              const busy = working === publicationId(scene);
              return (
                <li
                  key={publicationId(scene)}
                  className={`gallery-row${scene.blocked ? ' is-blocked' : ''}${confirming === publicationId(scene) ? ' is-confirming' : ''}`}
                >
                  <ScenePicture
                    className="gallery-row__picture"
                    scene={{
                      lookId: scene.official
                        ? premiumLookId(scene.sceneId)
                        : memberLookId(me ?? '', scene.sceneId),
                      authorId: scene.official
                        ? FLUIDEQ_CREATOR_ID
                        : (me ?? ''),
                      sceneId: scene.sceneId,
                      version: scene.version,
                      updatedAt: scene.updatedAt,
                    }}
                  />
                  <span className="gallery-row__text">
                    {/* The suggestion's tag beside the name, which gives
                        way with an ellipsis, so the row is never taller for
                        a suggestion (`ReviewSuggestion`). */}
                    <span className="review-row__name-line">
                      <span className="gallery-row__name">{name}</span>
                      {suggestion && (
                        <ReviewSuggestion suggestion={suggestion} />
                      )}
                    </span>
                    <span className="gallery-row__meta">
                      {categoriesLabel(t, scene)} ·{' '}
                      {t('plus.mine.version', {
                        version: String(scene.version),
                      })}{' '}
                      ·{' '}
                      {scene.updatedAt === scene.publishedAt
                        ? t('plus.mine.published', {
                            date: dates.format(new Date(scene.publishedAt)),
                          })
                        : t('plus.mine.updated', {
                            date: dates.format(new Date(scene.updatedAt)),
                          })}
                    </span>
                    {scene.official && (
                      <span className="gallery-pill gallery-row__official">
                        <Glyph name="plus" />
                        {t('plus.official.author')}
                      </span>
                    )}
                    {scene.blocked && (
                      <span className="gallery-row__blocked">
                        {t('plus.mine.blocked')}
                      </span>
                    )}
                    {sent && (
                      <ReviewState
                        submission={sent}
                        liveVersion={scene.version}
                      />
                    )}
                  </span>
                  {!scene.official && (
                    <dl className="gallery-row__numbers">
                      <div>
                        <dt>{t('plus.scene.likes')}</dt>
                        <dd>{numbers.format(scene.likes)}</dd>
                      </div>
                      <div>
                        <dt>{t('plus.scene.adds')}</dt>
                        <dd>{numbers.format(scene.adds)}</dd>
                      </div>
                    </dl>
                  )}
                  <span className="gallery-row__actions">
                    {confirming === publicationId(scene) ? (
                      <>
                        <span className="gallery-row__confirm">
                          {t('plus.mine.confirm', { name })}
                        </span>
                        <button
                          type="button"
                          className="button small subtle"
                          disabled={busy}
                          onClick={() => setConfirming(undefined)}
                        >
                          {t('plus.mine.confirmNo')}
                        </button>
                        <button
                          type="button"
                          className={`button small danger${busy ? ' is-running' : ''}`}
                          aria-busy={busy}
                          onClick={() => {
                            if (!busy) {
                              unpublish(scene, name);
                            }
                          }}
                        >
                          {t('plus.mine.confirmYes')}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="button small subtle"
                        onClick={() => setConfirming(publicationId(scene))}
                      >
                        {t('plus.mine.unpublish')}
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
    </div>
  );
}

/** Changing accounts discards the old list and all its pending actions before paint. */
export default function YourScenes({ me }: IYourScenesProps) {
  return <YourScenesList key={me ?? ''} me={me} />;
}
