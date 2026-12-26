/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  BrowserWindow,
  dialog,
  ipcMain,
  type OpenDialogOptions,
} from 'electron';
import fs from 'fs';
import path from 'path';
import {
  ALBUM_NAMES_SCOPES,
  type IAlbumNamesPage,
  type IAlbumNamesQuery,
  type IAlbumNamesStarted,
  type IAlbumNamesWrite,
} from '../../common/library/albumNames';
import type { TAlbumFolderLevel } from '../../common/library/folderNames';
import {
  type ITagFolderFacts,
  type ITagTrackMove,
  MAX_COVER_BYTES,
  type TTagCoverPick,
  type TTagItemAnswer,
  type TTagReadResult,
} from '../../common/library/tagFields';
import { albumNamesEdits, albumNamesPage } from '../library/libraryAlbumNames';
import type { ILibraryStore } from '../library/libraryStore';
import { storeArtwork } from '../library/libraryArtwork';
import { LYRICS_STORE_FOLDER } from '../library/libraryLyricsPlaces';
import { readFolderCover, readFolderFacts } from '../library/tagFolderFacts';
import type { ITagJobDeps } from '../library/tagJobDeps';
import type { ITagJobs } from '../library/tagJobs';
import followKaraokeSong from '../karaokeSongFollow';
import mainText from '../mainText';

/** Songs one read may ask for; the window reads a folder in pages. */
const MAX_READ_IDS = 50;

/** Songs one folder-facts ask may name: the most a folder editor opens on. */
const MAX_FOLDER_IDS = 5000;

const ANSWERS: readonly TTagItemAnswer[] = ['retry', 'skip', 'make-writable'];

export interface ILibraryTagsIpcDeps {
  userDataDir: string;
  store: ILibraryStore;
  getMainWindow: () => BrowserWindow | null;
  announce: () => void;
  /** The player's hold on a file let go for a write (`releaseDspHostFile`). */
  releaseFile?: ITagJobDeps['releaseFile'];
  /** Songs a write renamed: the playlists and the window follow them. */
  onTracksMoved: (moves: readonly ITagTrackMove[]) => void;
}

const isId = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 512;

const isFolder = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= 4096;

const LEVELS: readonly TAlbumFolderLevel[] = ['folder', 'parent'];

/** Folders one Save may name or leave out by hand. */
const MAX_FOLDERS_BY_HAND = 20000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The list asked for, or `undefined` for anything else. */
const guardAlbumNamesQuery = (raw: unknown): IAlbumNamesQuery | undefined => {
  if (!isRecord(raw)) {
    return undefined;
  }
  const scope = ALBUM_NAMES_SCOPES.find((one) => one === raw.scope);
  const level = LEVELS.find((one) => one === raw.level);
  const { beneath, offset } = raw;
  if (
    scope === undefined ||
    level === undefined ||
    (beneath !== undefined && !isFolder(beneath)) ||
    typeof offset !== 'number' ||
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    return undefined;
  }
  return {
    scope,
    level,
    offset,
    ...(beneath === undefined ? {} : { beneath }),
  };
};

/** A Save of the list, or `undefined` for anything else. */
const guardAlbumNamesWrite = (raw: unknown): IAlbumNamesWrite | undefined => {
  const query = guardAlbumNamesQuery(
    isRecord(raw) ? { ...raw, offset: 0 } : raw,
  );
  if (query === undefined || !isRecord(raw)) {
    return undefined;
  }
  const { typed, skipped } = raw;
  if (
    !isRecord(typed) ||
    !Array.isArray(skipped) ||
    Object.keys(typed).length > MAX_FOLDERS_BY_HAND ||
    skipped.length > MAX_FOLDERS_BY_HAND ||
    !skipped.every(isFolder) ||
    !Object.entries(typed).every(
      ([folder, album]) =>
        isFolder(folder) && typeof album === 'string' && album.length <= 1024,
    )
  ) {
    return undefined;
  }
  return {
    scope: query.scope,
    level: query.level,
    ...(query.beneath === undefined ? {} : { beneath: query.beneath }),
    typed: typed as Record<string, string>,
    skipped,
  };
};

type TTagEngine = typeof import('../library/tagEngine');

/**
 * The tag editor's calls: songs' tags read, a write started, its files
 * answered for, and Undo.
 *
 * BY ID ONLY, like every Library call: the window names songs the store
 * knows and the values to give them; main finds the files, checks every
 * value (`tagRequestGuard.ts`) and writes through a copy renamed into place
 * (`tagWrite.ts`). Progress comes back on `library-tags-job`.
 *
 * The engine itself loads on the first call (`tagEngine.ts`).
 */
export const registerLibraryTagsIpc = ({
  userDataDir,
  store,
  getMainWindow,
  announce,
  releaseFile,
  onTracksMoved,
}: ILibraryTagsIpcDeps): void => {
  let engine: Promise<TTagEngine> | undefined;
  let jobs: ITagJobs | undefined;

  const loadEngine = (): Promise<TTagEngine> => {
    engine = engine ?? import('../library/tagEngine');
    return engine;
  };

  const loadJobs = async (): Promise<ITagJobs> => {
    const { createTagJobs } = await loadEngine();
    jobs =
      jobs ??
      createTagJobs({
        store,
        undoRoot: path.join(userDataDir, 'library-tag-undo'),
        storeArtwork: (bytes) => storeArtwork(userDataDir, bytes),
        announce,
        send: (state) =>
          getMainWindow()?.webContents.send('library-tags-job', state),
        releaseFile,
        lyricsStoreDir: path.join(userDataDir, LYRICS_STORE_FOLDER),
        onMoved: onTracksMoved,
        onFileChanged: async (before, after) => {
          const move = await followKaraokeSong(userDataDir, before, after);
          if (move) {
            getMainWindow()?.webContents.send('karaoke-song-moved', move);
          }
        },
      });
    return jobs;
  };

  ipcMain.handle('library-tags-read', async (_event, rawIds: unknown) => {
    if (!Array.isArray(rawIds) || rawIds.length > MAX_READ_IDS) {
      return [];
    }
    const { readTrackTagSheet } = await loadEngine();
    return rawIds.map((rawId): TTagReadResult => {
      if (!isId(rawId)) {
        return { state: 'missing' };
      }
      const track = store.track(rawId);
      if (track === undefined) {
        return { state: 'missing' };
      }
      if (track.kind !== 'audio') {
        return { state: 'unsupported' };
      }
      return readTrackTagSheet(track.id, track.path);
    });
  });

  ipcMain.handle('library-tags-write', async (_event, rawRequest: unknown) => {
    const { guardTagWriteRequest } = await loadEngine();
    const request = guardTagWriteRequest(rawRequest, store.track);
    if (request === undefined) {
      return undefined;
    }
    return (await loadJobs()).start(request.items);
  });

  // "Name albums by their folder" over a big folder or the whole Library:
  // a page of folders from the index, and a Save written by the same jobs
  // (and the same Undo) as every other write.
  ipcMain.handle(
    'library-tags-album-names',
    (_event, rawQuery: unknown): IAlbumNamesPage | undefined => {
      const query = guardAlbumNamesQuery(rawQuery);
      return query === undefined ? undefined : albumNamesPage(store, query);
    },
  );

  ipcMain.handle(
    'library-tags-album-names-write',
    async (
      _event,
      rawRequest: unknown,
    ): Promise<IAlbumNamesStarted | undefined> => {
      const request = guardAlbumNamesWrite(rawRequest);
      if (request === undefined) {
        return undefined;
      }
      const { guardTagWriteRequest, MAX_WRITE_ITEMS } = await loadEngine();
      const named = albumNamesEdits(store, request, MAX_WRITE_ITEMS);
      const guarded =
        named.edits.length === 0
          ? undefined
          : guardTagWriteRequest(
              { edits: named.edits, covers: {} },
              store.track,
            );
      if (guarded === undefined) {
        return undefined;
      }
      const jobId = (await loadJobs()).start(guarded.items);
      return { jobId, folders: named.folders, left: named.left };
    },
  );

  // Answers for a job only exist once a job does, so these never load the
  // engine themselves.
  ipcMain.handle('library-tags-cancel', (_event, rawJobId: unknown) => {
    if (isId(rawJobId)) {
      jobs?.cancel(rawJobId);
    }
  });

  ipcMain.handle(
    'library-tags-answer',
    (_event, rawJobId: unknown, rawTrackId: unknown, rawAnswer: unknown) => {
      const answer = ANSWERS.find((candidate) => candidate === rawAnswer);
      if (isId(rawJobId) && isId(rawTrackId) && answer !== undefined) {
        jobs?.answer(rawJobId, rawTrackId, answer);
      }
    },
  );

  ipcMain.handle('library-tags-undo', (_event, rawJobId: unknown) =>
    isId(rawJobId) ? jobs?.undo(rawJobId) : undefined,
  );

  // What the songs' album folders hold for Fix tags: a CUE sheet and a
  // picture. Folders are found from the songs, one read each, in turn.
  ipcMain.handle(
    'library-tags-folder-facts',
    async (_event, rawIds: unknown): Promise<ITagFolderFacts[]> => {
      if (!Array.isArray(rawIds) || rawIds.length > MAX_FOLDER_IDS) {
        return [];
      }
      const folders = new Set<string>();
      rawIds.forEach((rawId) => {
        const track = isId(rawId) ? store.track(rawId) : undefined;
        if (track?.kind === 'audio') {
          folders.add(path.dirname(track.path));
        }
      });
      // One folder at a time: a folder of a hundred albums is a hundred
      // listings one after another, not a hundred at once.
      return [...folders].reduce<Promise<ITagFolderFacts[]>>(
        async (done, folder) => [
          ...(await done),
          await readFolderFacts(folder),
        ],
        Promise.resolve([]),
      );
    },
  );

  // A song's own cover at full size, for the album editor's choice of one
  // of its songs' covers for all of them. By id only, like every call here.
  ipcMain.handle(
    'library-tags-track-cover',
    async (_event, rawTrackId: unknown): Promise<TTagCoverPick> => {
      const track = isId(rawTrackId) ? store.track(rawTrackId) : undefined;
      if (track === undefined || track.kind !== 'audio') {
        return { state: 'refused' };
      }
      const { readTrackCover } = await loadEngine();
      const bytes = readTrackCover(track.path);
      return bytes === undefined || bytes.length > MAX_COVER_BYTES
        ? { state: 'refused' }
        : { state: 'ok', bytes };
    },
  );

  ipcMain.handle(
    'library-tags-folder-cover',
    async (_event, rawTrackId: unknown): Promise<TTagCoverPick> => {
      const track = isId(rawTrackId) ? store.track(rawTrackId) : undefined;
      return track
        ? readFolderCover(path.dirname(track.path))
        : { state: 'refused' };
    },
  );

  // Choose… for a cover opens in the song's own folder, where an album's
  // folder.jpg or front.jpg already sits (Ivan, 2026-11-16: "make sure this
  // explorer opens on the album folder"). A file input cannot be told where
  // to start, so the dialog is main's, and main reads the file it returns.
  ipcMain.handle(
    'library-tags-cover-pick',
    async (_event, rawTrackId: unknown): Promise<TTagCoverPick> => {
      const track = isId(rawTrackId) ? store.track(rawTrackId) : undefined;
      const window = getMainWindow();
      const options: OpenDialogOptions = {
        defaultPath: track ? path.dirname(track.path) : undefined,
        properties: ['openFile'],
        filters: [
          {
            name: mainText('files.type.pictures'),
            extensions: ['jpg', 'jpeg', 'png'],
          },
        ],
      };
      const result = window
        ? await dialog.showOpenDialog(window, options)
        : await dialog.showOpenDialog(options);
      const [file] = result.filePaths;
      if (result.canceled || file === undefined) {
        return { state: 'canceled' };
      }
      try {
        const { size } = await fs.promises.stat(file);
        if (size === 0 || size > MAX_COVER_BYTES) {
          return { state: 'refused' };
        }
        return {
          state: 'ok',
          bytes: new Uint8Array(await fs.promises.readFile(file)),
        };
      } catch (error) {
        // eslint-disable-next-line no-console -- context-rich error before it is dropped; the window says the picture could not be used
        console.error(`Could not read the picked cover ${file}`, error);
        return { state: 'refused' };
      }
    },
  );
};
