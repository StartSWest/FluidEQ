import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { TranslationKey } from 'common/i18n';
import { formatPackBytes, MAX_PUBLISH_BYTES } from 'common/scenePackSize';
import { versionToPublish, type TVersionNotes } from 'common/sceneVersionNote';
import {
  heldVersionOf,
  type IPublishedScene,
  type TPlusCategory,
} from 'common/plusGallery';
import {
  PLUS_MAX_PUBLISHED_SCENES,
  PLUS_TERMS_VERSION,
} from 'common/plusTerms';
import { requestAccountPanel } from '../account/accountPanel';
import { getAccountSnapshot, useAccount } from '../account/accountStore';
import { useTranslation } from '../utils/I18nContext';
import type { ISceneFrame } from '../graph/sceneGl';
import {
  blobAsDataUrl,
  renderCapturedStill,
  renderSceneStill,
} from '../graph/sceneStill';
import { markGalleryStale } from '../plus/galleryStore';
import { reportInfo } from '../utils/logger';
import {
  publishStudioScene,
  studioTermsAgreed,
  type IStudioView,
} from './studioStore';
import type { TPublishAttempt } from './versionLine';
import type { ISharingNotice } from './useStudioSharing';
import preparePublishPreview, {
  type IPreparedPublishPreview,
} from './preparePublishPreview';
import useStudioPublishProgress from './useStudioPublishProgress';
import usePublishNote, { noteFieldsOf } from './usePublishNote';

export type { IPreparedPublishPreview } from './preparePublishPreview';

const PUBLISH_FAILURES: Record<string, TranslationKey> = {
  cancelled: 'studio.publish.videoStopped',
  'preview-invalid': 'studio.publish.videoNotRecorded',
  'preview-stale': 'studio.publish.videoChanged',
  'preview-upload': 'studio.publish.videoUploadFailed',
  terms: 'studio.publish.outdated',
  offline: 'studio.publish.offline',
  banned: 'studio.export.banned',
  'rate-limited': 'studio.publish.rateLimited',
  'too-many-this-month': 'studio.publish.tooManyThisMonth',
  'too-many-scenes': 'studio.publish.tooManyScenes',
  refused: 'studio.export.refused',
  'signed-out': 'studio.publish.signedOut',
  forbidden: 'plus.gallery.error.forbidden',
  unconfirmed: 'store.error.unconfirmed',
  'no-build': 'studio.export.refused',
  'no-picture': 'studio.publish.noPicture',
  'official-copy': 'studio.publish.officialCopy',
  'version-not-raised': 'studio.publish.versionTaken',
  'pack-differs': 'studio.publish.packDiffers',
  'taken-down': 'studio.publish.takenDown',
  deleted: 'studio.publish.deleted',
  'inspect-only': 'studio.inspect.locked',
  'too-large': 'studio.publish.tooLarge',
  'blocked-scene': 'studio.publish.blockedScene',
  'blocked-account': 'studio.publish.blockedAccount',
  'no-receipt': 'studio.publish.noReceipt',
  server: 'studio.publish.failed',
};

/** The numbers a refusal's sentence names, where it names one. */
const PUBLISH_FAILURE_VARS: Partial<Record<string, Record<string, string>>> = {
  'too-many-scenes': { count: String(PLUS_MAX_PUBLISHED_SCENES) },
  'too-large': { limit: formatPackBytes(MAX_PUBLISH_BYTES) },
};

/**
 * How many covers the dialog keeps to choose between: the one it opened with
 * and the latest captures, one row of them at every width the dialog has.
 */
export const MAX_SHOTS = 4;

export interface IPublishPicture {
  /** The WebP bytes sent with the scene. */
  bytes: Uint8Array;
  /** The same picture, for the dialog to show. */
  url: string;
}

export interface IPublishShot {
  id: number;
  /** Drawn from the showcase when the dialog opened, or caught by the member. */
  kind: 'auto' | 'captured';
  /** Absent while it is still being drawn. */
  picture?: IPublishPicture;
}

export interface IPublishDraft {
  shots: readonly IPublishShot[];
  /** The shot the gallery gets. Always one with a picture. */
  chosen: number;
  /** This scene as it is already published, when it is. */
  published?: IPublishedScene;
  /**
   * The number this publication has to go out above: the published one, or
   * the highest the scene was ever out at when it has been unpublished since
   * (server migration 0039). The dialog shows the number the press sends.
   */
  held?: number;
  /**
   * What the member's AI wrote about its own change, read from the project as
   * the dialog opens so it is the line for THIS version rather than one left
   * over in the field from the last publication.
   */
  suggestedNotes?: TVersionNotes;
  /**
   * The categories the member's AI would file the scene under, the better
   * first (`sceneCategoryGuide.ts`): chosen until the member picks, and
   * passed over for a scene in the gallery, which opens on its own.
   */
  suggestedCategories?: readonly TPlusCategory[];
  /**
   * The scene's chat was asked for the line because the notes had none, and
   * has not answered yet (`usePublishNote.ts`).
   */
  noteWriting?: boolean;
  /**
   * The notes hold a line FluidEQ cannot use (`whatsNewUnreadable`): the
   * dialog says so plainly instead of showing an empty box.
   */
  noteUnreadable?: boolean;
  /**
   * The member changed the line, and the scene's chat is writing it in every
   * language now; `noteTranslated` once that reply has ended.
   */
  noteTranslating?: boolean;
  noteTranslated?: boolean;
  /**
   * No chat could take the translation: the line goes in every language as
   * written, and the dialog says so quietly.
   */
  noteAsWritten?: boolean;
  /** Whether the Plus terms this app carries were agreed on this computer. */
  agreed: boolean;
  /** The last capture could not be drawn. */
  missed: boolean;
}

/** The picture, as the bytes sent and the image the dialog shows. */
const readStill = async (blob: Blob): Promise<IPublishPicture> => ({
  bytes: new Uint8Array(await blob.arrayBuffer()),
  url: await blobAsDataUrl(blob),
});

/**
 * The oldest covers are let go past
 * `MAX_SHOTS` — never the chosen one, and never one still being drawn.
 */
const trimShots = (draft: IPublishDraft): IPublishDraft => {
  let { shots } = draft;
  while (shots.length > MAX_SHOTS) {
    const oldest = shots.findIndex(
      (entry) => entry.id !== draft.chosen && entry.picture !== undefined,
    );
    if (oldest < 0) {
      break;
    }
    shots = shots.filter((_, index) => index !== oldest);
  }
  return { ...draft, shots };
};

/**
 * Publish, from the Studio: a cover for the scene, the dialog, and everything
 * the server can say back.
 *
 * Every cover is the real scene — this version of the project's own pack —
 * drawn off the stage at the gallery's full quality (see `sceneStill.ts`).
 * The dialog opens on one drawn from the showcase signal, a busy chorus over
 * moving noise, so there is a good cover before the member does anything.
 * Then the scene plays in the dialog and every capture is the moment on
 * screen, drawn again at full size from what the scene heard; the newest
 * capture becomes the cover, and the others stay beside it to go back to.
 */
export default function useStudioPublish(
  view: IStudioView,
  playing: boolean,
  name: string,
  /** A publication landed: what the settings go back to has just moved. */
  onPublished: () => void,
) {
  const [preparing, setPreparing] = useState(false);
  const [draft, showDraft] = useState<IPublishDraft>();
  const [publishing, setPublishing] = useState(false);
  const [notice, setNotice] = useState<ISharingNotice>();
  // What the last press did with this project, for the Studio's line
  // (`TPublishAttempt`): filed under the project and account it was made
  // for, so another project's line never says it.
  const [attempt, setAttempt] = useState<{
    for: string;
    attempt: TPublishAttempt;
  }>();
  const nextShot = useRef(0);
  const currentDraft = useRef<IPublishDraft | undefined>(undefined);
  const retryDraft = useRef<IPublishDraft | undefined>(undefined);
  const preparingRef = useRef(false);
  const publishingRef = useRef(false);
  const generation = useRef(0);
  // A Publish window being prepared when a new build landed: opened again,
  // on that build, once `begin` holds it.
  const reopen = useRef(false);
  const lastChoice = useRef(0);
  const accountId = useAccount().identity?.id;
  const { locale, t } = useTranslation();
  const { pack } = view;
  // What a running publication and a shown notice belong to: this project,
  // for this account. Kept in a ref by the layout effect below, so an answer
  // that lands later is filed under the project it was started on.
  const projectKey = `${accountId ?? ''}/${view.state.activeId ?? ''}`;
  const projectKeyRef = useRef(projectKey);
  const publishingFor = useRef<string | undefined>(undefined);
  const noticeFor = useRef<string | undefined>(undefined);
  const showNotice = useCallback((next: ISharingNotice | undefined) => {
    noticeFor.current = next ? projectKeyRef.current : undefined;
    setNotice(next);
  }, []);
  const {
    phase,
    begin: beginProgress,
    abandon,
    requestCancel: requestProgressCancel,
  } = useStudioPublishProgress();

  // Event handlers can run twice before React commits; refs also keep pending
  // captures and the bytes being published in the same synchronous draft.
  const setDraft = useCallback((next: IPublishDraft | undefined) => {
    currentDraft.current = next;
    showDraft(next);
  }, []);
  const { translate: translateNote, write: writeNote } = usePublishNote(
    draft,
    currentDraft,
    setDraft,
    view.state.activeId,
  );

  const cancel = useCallback(() => {
    abandon();
    generation.current += 1;
    // A send let go of answers nobody: the line stops saying it is on its
    // way. A failure already said stays, for its own project.
    setAttempt((now) => (now?.attempt.kind === 'sending' ? undefined : now));
    preparingRef.current = false;
    publishingRef.current = false;
    publishingFor.current = undefined;
    retryDraft.current = undefined;
    setPreparing(false);
    setPublishing(false);
    setDraft(undefined);
  }, [setDraft, abandon]);

  const requestCancel = useCallback(async () => {
    if (!publishingRef.current || (await requestProgressCancel())) {
      cancel();
    }
  }, [requestProgressCancel, cancel]);

  // A cover belongs to one account and one build: an old promise must never
  // reopen its dialog or clear a replacement project's work. A publication
  // belongs to its project and account alone, because it rebuilds that
  // project itself: main writes the version it goes out under into
  // pack.json, then records it as published, and each of those reached here
  // as a new build or view before the answer did. Cancelling on them threw
  // the answer away, so a publication that went through never said so
  // (2026-11-08). A notice likewise stays until the project or account
  // changes, or the next action replaces it.
  //
  // AN OPEN DIALOG STAYS THROUGH ITS OWN PROJECT'S REBUILDS (Ivan,
  // 2026-11-23: "after the chat ended, it closed the publish window"). The
  // dialog asks the scene's chat for its line, and the chat's reply ending
  // builds the project again: every such build closed the dialog the member
  // was working in, covers and line with it. A new build of the same
  // project now reaches the open dialog as its new scene — the stage plays
  // it, and the clip is recorded from it at the press. Another project or
  // account, a build that broke, or a build while the dialog is still being
  // prepared (its first cover would be of the old one) still close it.
  //
  // A NEW BUILD WHILE THE WINDOW IS STILL BEING PREPARED OPENS IT AGAIN, on
  // the new build. It used to close it and say nothing: the press of Publish
  // came to nothing, with no error and no window (a tester's 3.0, 2026-12-20,
  // on Windows and Linux alike, where every announcement of the Studio was
  // taken for a new build; `studioStore.ts`).
  useLayoutEffect(() => {
    const keptOpen =
      projectKeyRef.current === projectKey &&
      currentDraft.current !== undefined &&
      !view.problems;
    if (publishingFor.current !== projectKey && !keptOpen) {
      const rebuiltWhilePreparing =
        preparingRef.current &&
        projectKeyRef.current === projectKey &&
        !view.problems;
      cancel();
      reopen.current = rebuiltWhilePreparing;
    }
    if (noticeFor.current !== projectKey) {
      noticeFor.current = undefined;
      setNotice(undefined);
    }
    projectKeyRef.current = projectKey;
  }, [cancel, pack, view.serial, view.problems, projectKey]);

  // Whatever is still on its way when the Studio closes answers nobody.
  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  const isCurrent = useCallback(
    (started: number) =>
      generation.current === started &&
      getAccountSnapshot().identity?.id === accountId,
    [accountId],
  );

  const begin = useCallback(() => {
    if (
      preparingRef.current ||
      publishingRef.current ||
      currentDraft.current ||
      !playing ||
      !pack ||
      view.problems
    ) {
      return;
    }
    showNotice(undefined);
    if (retryDraft.current) {
      setDraft(retryDraft.current);
      retryDraft.current = undefined;
      return;
    }
    const started = generation.current;
    preparingRef.current = true;
    setPreparing(true);
    const sceneId = pack.id;
    const published = window.electron?.ipcRenderer
      ?.myPublishedScenes?.()
      .then((outcome) =>
        outcome.ok
          ? {
              scene: outcome.scenes
                .filter((scene) => scene.sceneId === sceneId)
                .sort((one, two) => two.version - one.version)[0],
              // The number the publication will go out above, decided as
              // the press decides it (`heldVersionOf`, floors included): the
              // number shown and the number sent have to be the same, or the
              // dialog promises a version the press does not deliver.
              held: heldVersionOf(outcome.scenes, sceneId, outcome.floors),
            }
          : undefined,
      )
      .catch(() => undefined);
    const still = renderSceneStill(pack).then((blob) =>
      blob ? readStill(blob) : undefined,
    );
    const projectId = view.state.activeId;
    const suggested = projectId
      ? (window.electron?.ipcRenderer
          ?.readStudioNotes?.(projectId)
          .catch(() => undefined) ?? Promise.resolve(undefined))
      : Promise.resolve(undefined);
    const opened = performance.now();
    Promise.all([still, published, studioTermsAgreed(), suggested])
      .then(([picture, alreadyPublished, agreed, notes]) => {
        const noteFields = noteFieldsOf(notes, alreadyPublished?.scene);
        // What the press of Publish waits on before the dialog shows: the
        // cover drawn, the gallery and the terms asked, the notes read.
        reportInfo(
          `Studio publish: dialog ready in ${Math.round(performance.now() - opened)} ms.`,
        );
        if (!isCurrent(started)) {
          return undefined;
        }
        preparingRef.current = false;
        setPreparing(false);
        if (!picture) {
          showNotice({ ok: false, key: 'studio.publish.noPicture' });
          return undefined;
        }
        nextShot.current += 1;
        const id = nextShot.current;
        setDraft({
          shots: [{ id, kind: 'auto', picture }],
          chosen: id,
          agreed: agreed >= PLUS_TERMS_VERSION,
          missed: false,
          ...(alreadyPublished?.scene
            ? { published: alreadyPublished.scene }
            : {}),
          ...(alreadyPublished?.held !== undefined
            ? { held: alreadyPublished.held }
            : {}),
          ...noteFields,
        });
        return undefined;
      })
      .catch(() => {
        if (!isCurrent(started)) {
          return;
        }
        preparingRef.current = false;
        setPreparing(false);
        showNotice({ ok: false, key: 'studio.publish.noPicture' });
      });
  }, [
    playing,
    pack,
    view.state.activeId,
    view.problems,
    isCurrent,
    setDraft,
    showNotice,
  ]);

  // After the layout effect above let go of a window being prepared for a
  // new build: `begin` is the new build's by now, and prepares it again.
  useEffect(() => {
    if (reopen.current) {
      reopen.current = false;
      begin();
    }
  }, [begin]);

  /**
   * A cover from the moment on the dialog's stage: `frames` are what the
   * scene heard up to it (see `momentRecorder.ts`). It shows at once as a
   * cover being drawn, and becomes the chosen one when it is ready.
   */
  const capture = useCallback(
    (frames: readonly ISceneFrame[], daylight?: number) => {
      const { current } = currentDraft;
      if (
        !pack ||
        !current ||
        publishingRef.current ||
        frames.length === 0 ||
        current.shots.filter((shot) => !shot.picture).length >= MAX_SHOTS - 1
      ) {
        return;
      }
      nextShot.current += 1;
      const id = nextShot.current;
      lastChoice.current = id;
      setDraft(
        trimShots({
          ...current,
          shots: [...current.shots, { id, kind: 'captured' }],
          missed: false,
        }),
      );
      const started = generation.current;
      // Only into the dialog it was captured in: one closed and opened again
      // while this was drawing is a different draft.
      const holds = () =>
        isCurrent(started) &&
        currentDraft.current?.shots.some((shot) => shot.id === id)
          ? currentDraft.current
          : undefined;
      const drop = () => {
        const mine = holds();
        if (mine) {
          setDraft({
            ...mine,
            shots: mine.shots.filter((shot) => shot.id !== id),
            missed: true,
          });
        }
      };
      renderCapturedStill(pack, frames, daylight)
        .then((blob) => (blob ? readStill(blob) : undefined))
        .then((picture) => {
          if (!picture) {
            drop();
            return undefined;
          }
          const mine = holds();
          if (mine) {
            setDraft(
              trimShots({
                ...mine,
                // Completion order is not capture order, and neither may
                // replace a manual choice or the cover already being sent.
                chosen:
                  lastChoice.current === id && !publishingRef.current
                    ? id
                    : mine.chosen,
                shots: mine.shots.map((shot) =>
                  shot.id === id ? { ...shot, picture } : shot,
                ),
              }),
            );
          }
          return undefined;
        })
        .catch(drop);
    },
    [pack, isCurrent, setDraft],
  );

  const choose = useCallback(
    (id: number) => {
      const { current } = currentDraft;
      if (
        !publishingRef.current &&
        current?.shots.some((shot) => shot.id === id && shot.picture)
      ) {
        lastChoice.current = id;
        setDraft({ ...current, chosen: id });
      }
    },
    [setDraft],
  );

  const publish = useCallback(
    (
      category: TPlusCategory,
      category2?: TPlusCategory,
      note?: TVersionNotes,
      preview?: IPreparedPublishPreview,
    ) => {
      const mine = currentDraft.current;
      const cover = mine?.shots.find((shot) => shot.id === mine.chosen);
      if (!mine || !cover?.picture || publishingRef.current || view.problems) {
        return;
      }
      const { picture } = cover;
      const started = generation.current;
      const attemptFor = projectKeyRef.current;
      const version = versionToPublish(mine.held);
      publishingRef.current = true;
      publishingFor.current = attemptFor;
      showNotice(undefined);
      setPublishing(true);
      setAttempt({ for: attemptFor, attempt: { kind: 'sending', version } });
      // A failure is said twice: by the notice, as it happens, and by the
      // line, until the next send. `reason` is the line's: the server's own
      // words where the notice wraps them in the general sentence.
      const failed = (
        key: TranslationKey,
        vars?: Record<string, string>,
        reason = t(key, vars),
      ) => {
        setAttempt({
          for: attemptFor,
          attempt: { kind: 'failed', version, reason },
        });
        // Show the error on the bench, keeping completed covers for the next
        // Publish click. Pending captures cannot be resumed once closed.
        retryDraft.current = {
          ...mine,
          shots: (currentDraft.current ?? mine).shots.filter(
            (shot) => shot.picture,
          ),
        };
        setDraft(undefined);
        publishingRef.current = false;
        publishingFor.current = undefined;
        setPublishing(false);
        showNotice({ ok: false, key, ...(vars ? { vars } : {}) });
      };
      const pressed = performance.now();
      const prepare = async () => {
        const media = preview
          ? await preparePublishPreview(preview, beginProgress())
          : undefined;
        if (media) {
          reportInfo(
            `Studio publish: clip prepared in ${Math.round(performance.now() - pressed)} ms.`,
          );
        }
        if (!isCurrent(started)) {
          return { ok: false as const, reason: 'no-build' as const };
        }
        return publishStudioScene(
          PLUS_TERMS_VERSION,
          category,
          picture.bytes,
          category2,
          note,
          media,
        );
      };
      prepare()
        .then((outcome) => {
          // The whole wait as the member had it; main's line says where.
          reportInfo(
            `Studio publish: answered ${((performance.now() - pressed) / 1000).toFixed(1)} s after the press.`,
          );
          // Even a publication whose dialog has gone away changed the gallery,
          // and moved the settings the Studio's Reset goes back to.
          if (outcome.ok) {
            markGalleryStale();
            onPublished();
          }
          if (!isCurrent(started)) {
            return undefined;
          }
          publishingRef.current = false;
          publishingFor.current = undefined;
          setPublishing(false);
          if (outcome.ok) {
            // The server's word on it is what the line says from now on.
            setAttempt(undefined);
            setDraft(undefined);
            // Waiting for the admin is not in the gallery yet, and saying it
            // was would send the maker looking for a scene nobody can see.
            const waits = outcome.review === 'pending';
            let key: TranslationKey = mine.published
              ? 'studio.publish.updated'
              : 'studio.publish.done';
            if (waits) {
              key = mine.published
                ? 'studio.publish.submittedUpdate'
                : 'studio.publish.submitted';
            }
            showNotice({ ok: true, key, vars: { name } });
            return undefined;
          }
          // Only a server from before the free Studio still says this.
          if (outcome.reason === 'not-entitled') {
            setAttempt(undefined);
            setDraft(undefined);
            requestAccountPanel('home');
            return undefined;
          }
          // No name and @handle yet (premium 7d5b76c): the sentence says where
          // they are set, and the account panel opens on that form. The
          // covers wait for the next press, as after any refusal.
          if (outcome.reason === 'identity-required') {
            failed('studio.publish.identityRequired');
            requestAccountPanel('name');
            return undefined;
          }
          // A block the admin chose says the day it ends, in this language.
          const until = outcome.blockedUntil
            ? new Intl.DateTimeFormat(locale, {
                month: 'long',
                day: 'numeric',
              }).format(new Date(outcome.blockedUntil))
            : undefined;
          // NEVER A FAILURE WITHOUT THE SERVER'S WORD (a tester's 3.0,
          // 2026-12-20: no error and no confirmation). A refusal the app has
          // a sentence for says it; one it has none for says the general
          // sentence and, after it, what the server answered.
          const key =
            PUBLISH_FAILURES[outcome.reason] ?? 'studio.publish.failed';
          reportInfo(
            `Studio publish: not sent, ${outcome.reason}${outcome.said ? ` (the server said ${outcome.said})` : ''}.`,
          );
          if (outcome.said && !until) {
            failed(
              'studio.publish.failedSaid',
              {
                sentence: t(key, PUBLISH_FAILURE_VARS[outcome.reason]),
                said: outcome.said,
              },
              t('studio.line.serverSaid', { said: outcome.said }),
            );
            return undefined;
          }
          failed(
            key,
            until ? { date: until } : PUBLISH_FAILURE_VARS[outcome.reason],
          );
          // Stopped by the member: nothing failed, and the line goes back to
          // what the gallery says.
          if (outcome.reason === 'cancelled') {
            setAttempt(undefined);
          }
          return undefined;
        })
        .catch(() => {
          if (isCurrent(started)) {
            failed('studio.publish.failed');
          }
        });
    },
    [
      name,
      view.problems,
      isCurrent,
      setDraft,
      onPublished,
      beginProgress,
      showNotice,
      locale,
      t,
    ],
  );

  return {
    preparing,
    draft,
    publishing,
    notice,
    /** What the last press did with the open project, for the line. */
    attempt: attempt?.for === projectKey ? attempt.attempt : undefined,
    begin,
    capture,
    choose,
    publish,
    translateNote,
    writeNote,
    cancel,
    requestCancel,
    phase,
  };
}
