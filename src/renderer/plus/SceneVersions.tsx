/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef } from 'react';
import { versionLineIn, type IGalleryScene } from 'common/plusGallery';
import { isNewSceneVersion } from 'common/sceneVersionNote';
import { absoluteTime } from '../forum/forumTime';
import { useTranslation } from '../utils/I18nContext';

interface ISceneVersionsProps {
  scene: IGalleryScene;
  /** The version of it in this member's looks; undefined while it is not. */
  inLooks: number | undefined;
  /**
   * The server holds a version past the one this page was handed: every list
   * that had the scene is older than an approval, and the page asks again
   * rather than show the old version until something refreshes.
   */
  onNewerVersion: () => void;
}

const dateOf = (iso: string, locale: string) => {
  const then = Date.parse(iso);
  return Number.isFinite(then)
    ? new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(then)
    : '';
};

/**
 * Which version of a scene this is and what its maker wrote about it, on the
 * scene's page, under its name.
 *
 * The current version alone: a scene plays its latest version, and only that
 * one is kept on the server (Ivan, 2026-11-28: "only last version can be
 * loaded", "solo muestra current version", "and its notes"). There is no
 * list of earlier versions, no way to save or play one, and nothing about
 * versions the server let go of.
 */
export default function SceneVersions({
  scene,
  inLooks,
  onNewerVersion,
}: ISceneVersionsProps) {
  const { t, locale } = useTranslation();
  // What is new in this version, in the reader's language or English.
  const currentLine = versionLineIn(
    scene.versionNote,
    scene.versionNotes,
    locale,
  );
  const { authorId, sceneId, version, updatedAt } = scene;
  const newerRef = useRef(onNewerVersion);
  newerRef.current = onNewerVersion;

  useEffect(() => {
    let cancelled = false;
    window.electron?.ipcRenderer
      ?.galleryVersions?.(authorId, sceneId)
      .then((outcome) => {
        if (
          !cancelled &&
          outcome.ok &&
          outcome.versions.some((entry) => entry.version > version)
        ) {
          newerRef.current();
        }
        return undefined;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [authorId, sceneId, version, updatedAt]);

  const isNew = isNewSceneVersion(scene, Date.now());

  return (
    <section className="gallery-versions" aria-label={t('plus.version.title')}>
      <p
        className="gallery-versions__line"
        title={absoluteTime(updatedAt, locale)}
      >
        {t('plus.version.pageLine', {
          version: String(version),
          date: dateOf(updatedAt, locale),
        })}
        {isNew && (
          <span className="gallery-versions__new">{t('plus.version.new')}</span>
        )}
      </p>
      {/* An owner keeps the version they have until they update it, by
          design; the page says which that is, and that a newer one is out. */}
      {inLooks !== undefined && inLooks < version && (
        <p className="gallery-versions__yours">
          {t('plus.version.youHaveOut', {
            have: String(inLooks),
            version: String(version),
          })}
        </p>
      )}
      {currentLine && (
        <div className={`gallery-versions__note${isNew ? ' is-new' : ''}`}>
          <span className="gallery-versions__note-title">
            {t('plus.version.whatsNew', { version: String(version) })}
          </span>
          <p>{currentLine}</p>
        </div>
      )}
    </section>
  );
}
