/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import {
  ALBUM_NAMES_PAGE,
  ALBUM_NAMES_SCOPES,
  type IAlbumNamesPage,
  type TAlbumNamesScope,
} from '../../../common/library/albumNames';
import type { TranslationKey } from '../../../common/i18n';
import { useTranslation } from '../../utils/I18nContext';
import LibraryTagAlbumNameRow from './LibraryTagAlbumNameRow';
import LibraryTagBack from './LibraryTagBack';
import { useTagEditor } from './TagEditorContext';

const SCOPE_KEYS: Record<TAlbumNamesScope, TranslationKey> = {
  missing: 'library.tags.albumNames.scope.missing',
  other: 'library.tags.albumNames.scope.other',
  all: 'library.tags.albumNames.scope.all',
};

/** Rows held while the first page is read, so nothing moves when it lands. */
const PLACEHOLDER_ROWS = 8;

/**
 * "Name albums by their folder" over a big folder or a whole root: every
 * folder whose name proposes another album than its songs carry, a page at
 * a time from the Library's index (Ivan, 2026-12-15, picking the mockup's
 * "many albums" page). Each name can be typed over or left as it is; Save
 * writes them all through the same jobs, and the same Undo, as the editor.
 */
const LibraryTagAlbumNamesPage = () => {
  const { t } = useTranslation();
  const { view, adoptJob, close, job } = useTagEditor();
  const folderId = view?.kind === 'albumNames' ? view.folderId : undefined;
  const [scope, setScope] = useState<TAlbumNamesScope>('missing');
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<IAlbumNamesPage | undefined>(undefined);
  const [typed, setTyped] = useState<ReadonlyMap<string, string>>(
    () => new Map(),
  );
  /** Folders left as they are, with their songs, for the foot's count. */
  const [skipped, setSkipped] = useState<ReadonlyMap<string, number>>(
    () => new Map(),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [didFail, setDidFail] = useState(false);
  /** A Save that could not hold every folder: its job, and how many wait. */
  const [partial, setPartial] = useState<
    { jobId: string; left: number } | undefined
  >(undefined);
  const [reads, setReads] = useState(0);
  const asked = useRef(0);

  useEffect(() => {
    asked.current += 1;
    const ask = asked.current;
    window.electron.ipcRenderer
      .readLibraryAlbumNames({
        scope,
        level: 'folder',
        offset,
        ...(folderId === undefined ? {} : { beneath: folderId }),
      })
      .then((answer) => {
        // Only the latest ask: a scope pressed twice quickly never shows the
        // first one's rows.
        if (ask === asked.current) {
          setPage(answer);
        }
        return undefined;
      })
      .catch(() => undefined);
  }, [folderId, scope, offset, reads]);

  // The folders a partial Save wrote leave the list once their files are:
  // read it again when that write has settled.
  const settledJob = job?.isSettled ? job.jobId : undefined;
  useEffect(() => {
    if (partial !== undefined && settledJob === partial.jobId) {
      setTyped(new Map());
      setSkipped(new Map());
      setOffset(0);
      setReads((count) => count + 1);
    }
  }, [partial, settledJob]);

  if (view?.kind !== 'albumNames') {
    return null;
  }
  const changing = (page?.total ?? 0) - skipped.size;
  const songs =
    (page?.songs ?? 0) - [...skipped.values()].reduce((a, b) => a + b, 0);
  const hasEdits = typed.size > 0 || skipped.size > 0;
  // A name typed away to nothing names no album: Save waits for one.
  const hasBlank = [...typed].some(
    ([folder, album]) => album.trim() === '' && !skipped.has(folder),
  );

  const save = () => {
    if (changing <= 0 || isSaving || hasBlank) {
      return;
    }
    setIsSaving(true);
    setDidFail(false);
    window.electron.ipcRenderer
      .writeLibraryAlbumNames({
        scope,
        level: 'folder',
        ...(folderId === undefined ? {} : { beneath: folderId }),
        typed: Object.fromEntries(typed),
        skipped: [...skipped.keys()],
      })
      .then((started) => {
        setIsSaving(false);
        if (started === undefined) {
          setDidFail(true);
          return undefined;
        }
        adoptJob(started.jobId);
        if (started.left === 0) {
          close();
        } else {
          setPartial({ jobId: started.jobId, left: started.left });
        }
        return undefined;
      })
      .catch(() => {
        setIsSaving(false);
        setDidFail(true);
      });
  };

  const counts = page?.counts;
  const countOf = (one: TAlbumNamesScope): number | undefined => {
    if (counts === undefined) {
      return undefined;
    }
    return one === 'all' ? counts.missing + counts.other : counts[one];
  };
  const total = page?.total ?? 0;
  const rowsShown = page?.rows ?? [];

  return (
    <section className="library-tags-set library-tags-names">
      <div className="library-tags-set__scroll">
        <div className="library-tags-set__top">
          <LibraryTagBack />
        </div>
        <header className="library-tags-folders__head">
          <div className="library-tags-set__eyebrow">
            <b>{view.title}</b>
          </div>
          <h2>{t('library.tags.albumNames.title')}</h2>
          <p>{t('library.tags.albumNames.lead')}</p>
        </header>
        <div className="library-tags-names__scopes">
          <div
            className="library-tags-names__segments"
            role="group"
            aria-label={t('library.tags.albumNames.title')}
          >
            {ALBUM_NAMES_SCOPES.map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={scope === one}
                className={scope === one ? 'is-on' : undefined}
                onClick={() => {
                  setScope(one);
                  setOffset(0);
                }}
              >
                {t(SCOPE_KEYS[one], { count: countOf(one) ?? '—' })}
              </button>
            ))}
          </div>
          <span className="library-tags-names__same">
            {counts === undefined || counts.same === 0
              ? ' '
              : t('library.tags.albumNames.same', { count: counts.same })}
          </span>
        </div>

        <div className="library-tags-names__list" role="table">
          <div className="library-tags-names__head" role="row">
            <span role="columnheader">
              {t('library.tags.albumNames.col.folder')}
            </span>
            <span role="columnheader">
              {t('library.tags.albumNames.col.now')}
            </span>
            <span aria-hidden="true" />
            <span role="columnheader">
              {t('library.tags.albumNames.col.next')}
            </span>
            <span role="columnheader">
              {t('library.tags.albumNames.col.songs')}
            </span>
            <span aria-hidden="true" />
          </div>
          {page === undefined &&
            Array.from({ length: PLACEHOLDER_ROWS }, (_, index) => (
              <div
                // eslint-disable-next-line react/no-array-index-key -- placeholders with nothing else to tell them apart
                key={index}
                className="library-tags-names__row is-placeholder"
                role="row"
                aria-hidden="true"
              />
            ))}
          {page !== undefined && rowsShown.length === 0 && (
            <p className="library-tags-names__empty">
              {t('library.tags.albumNames.none')}
            </p>
          )}
          {rowsShown.map((row) => (
            <LibraryTagAlbumNameRow
              key={row.folder}
              row={row}
              typed={typed.get(row.folder)}
              isSkipped={skipped.has(row.folder)}
              onType={(album) =>
                setTyped((current) => {
                  const next = new Map(current);
                  if (album === undefined || album === row.name.album) {
                    next.delete(row.folder);
                  } else {
                    next.set(row.folder, album);
                  }
                  return next;
                })
              }
              onSkip={(isSkipped) =>
                setSkipped((current) => {
                  const next = new Map(current);
                  if (isSkipped) {
                    next.set(row.folder, row.songs);
                  } else {
                    next.delete(row.folder);
                  }
                  return next;
                })
              }
            />
          ))}
          {total > ALBUM_NAMES_PAGE && (
            <div className="library-tags-names__pager">
              <span>
                {t('library.tags.albumNames.page', {
                  from: offset + 1,
                  to: Math.min(offset + ALBUM_NAMES_PAGE, total),
                  total,
                })}
              </span>
              <button
                type="button"
                className="button small subtle"
                aria-label={t('library.tags.albumNames.previous')}
                title={t('library.tags.albumNames.previous')}
                disabled={offset === 0}
                onClick={() =>
                  setOffset((current) =>
                    Math.max(0, current - ALBUM_NAMES_PAGE),
                  )
                }
              >
                ‹
              </button>
              <button
                type="button"
                className="button small subtle"
                aria-label={t('library.tags.albumNames.next')}
                title={t('library.tags.albumNames.next')}
                disabled={offset + ALBUM_NAMES_PAGE >= total}
                onClick={() =>
                  setOffset((current) => current + ALBUM_NAMES_PAGE)
                }
              >
                ›
              </button>
            </div>
          )}
        </div>
      </div>
      <footer className="library-tags-set__foot">
        <div className="library-tags-set__what" aria-live="polite">
          <b>
            {changing === 1
              ? t('library.tags.albumNames.countOne')
              : t('library.tags.albumNames.count', {
                  count: Math.max(0, changing),
                })}
          </b>
          <span>
            {songs === 1
              ? t('library.tags.set.filesOne')
              : t('library.tags.set.files', { count: Math.max(0, songs) })}
          </span>
          {partial !== undefined && (
            <span className="library-tags__note" role="status">
              {t('library.tags.albumNames.more', { count: partial.left })}
            </span>
          )}
          {didFail && (
            <span className="library-tags__note is-warning" role="alert">
              {t('library.tags.saveFailed')}
            </span>
          )}
        </div>
        <div className="library-tags-set__actions">
          <button
            type="button"
            className="button small subtle"
            disabled={!hasEdits}
            onClick={() => {
              setTyped(new Map());
              setSkipped(new Map());
            }}
          >
            {t('library.tags.set.discard')}
          </button>
          <button
            type="button"
            className="button small"
            disabled={
              changing <= 0 || isSaving || hasBlank || page === undefined
            }
            onClick={save}
          >
            {changing === 1
              ? t('library.tags.albumNames.saveOne')
              : t('library.tags.albumNames.save', {
                  count: Math.max(0, changing),
                })}
          </button>
        </div>
      </footer>
    </section>
  );
};

export default LibraryTagAlbumNamesPage;
