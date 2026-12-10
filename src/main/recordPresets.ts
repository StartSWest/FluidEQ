/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import { ipcMain, type BrowserWindow, type IpcMainInvokeEvent } from 'electron';
import type { ILibraryTrack } from '../common/library/types';
import {
  RECORD_FILE_MAX_BYTES,
  RECORD_PRESETS_BESIDE,
  RECORD_PRESETS_FILENAME,
  RECORD_PRESETS_LOAD,
  RECORD_PRESETS_PUT,
  RECORD_PRESETS_REMOVE,
  RECORD_SONG_FILE_END,
  isRecordPresetId,
  readRecordPreset,
  readRecordPresetList,
  recordAlbumFileName,
  recordPresetId,
  type IRecordOf,
  type IRecordPreset,
  type IRecordPresetPut,
} from '../common/recordPresets';
import { albumKey } from '../common/library/grouping';
import writeFileAtomically from './atomicWrite';

/**
 * Where a record's own preset is kept (`common/recordPresets.ts`): in
 * FluidEQ's own folder, always, and in a small file beside the music where
 * the folder lets one be written.
 *
 * The copy beside the music is the one Ivan asked for, so the preset
 * travels with the song; the one in FluidEQ's folder is what plays, and is
 * all there is for music on a read-only disc or a share that refuses the
 * write. A refused write is not a failure to the member: the preset is kept
 * and the answer says only which of the two it has.
 *
 * The file beside the music is found through the Library and never through
 * a path the window names: main writes beside a file only when the Library
 * says that file is one of its songs.
 */

interface ILibraryAnswers {
  answer(request: { type: 'tracks'; ids: readonly string[] }): unknown;
}

export interface IRecordPresetsDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  /** The Library, once it is open. */
  getLibrary: () => ILibraryAnswers | undefined;
  logger: {
    warn(message: string, ...details: unknown[]): void;
    error(message: string, ...details: unknown[]): void;
  };
}

const isTrack = (value: unknown): value is ILibraryTrack =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { path?: unknown }).path === 'string';

/** The file beside the music for `record`, or nothing where the Library
 * does not know the song it stands beside. */
export const recordFileBeside = (
  record: IRecordOf,
  library: ILibraryAnswers | undefined,
): string | undefined => {
  const trackId = record.kind === 'song' ? record.key : record.trackId;
  if (!trackId || !library) {
    return undefined;
  }
  const found = library.answer({ type: 'tracks', ids: [trackId] });
  const track = Array.isArray(found) ? found.find(isTrack) : undefined;
  if (!track) {
    return undefined;
  }
  // Under the song file's whole name, its ending included: `song.mp3` and
  // `song.flac` in one folder are two songs, and shared one file.
  const { dir, base } = path.parse(track.path);
  return record.kind === 'song'
    ? path.join(dir, `${base}${RECORD_SONG_FILE_END}`)
    : path.join(dir, recordAlbumFileName(record.key));
};

export const loadRecordPresets = (
  userDataDir: string,
  logger: IRecordPresetsDeps['logger'],
  now: () => number = Date.now,
): IRecordPreset[] => {
  const file = path.join(userDataDir, RECORD_PRESETS_FILENAME);
  let contents: string;
  try {
    contents = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }
    throw error;
  }
  try {
    return readRecordPresetList(JSON.parse(contents));
  } catch {
    // Kept aside, as the member's presets are: a file that cannot be read
    // is never overwritten by an empty one.
    const aside = path.join(
      userDataDir,
      `record-presets.damaged-${now()}.json`,
    );
    fs.renameSync(file, aside);
    logger.error(`Record presets: ${file} could not be read; kept as ${aside}`);
    return [];
  }
};

const saveRecordPresets = (
  userDataDir: string,
  presets: readonly IRecordPreset[],
): void =>
  writeFileAtomically(
    path.join(userDataDir, RECORD_PRESETS_FILENAME),
    JSON.stringify(presets),
  );

const registerRecordPresetsIpc = ({
  getMainWindow,
  userDataDir,
  getLibrary,
  logger,
}: IRecordPresetsDeps): { dispose: () => void } => {
  let presets: IRecordPreset[] | undefined;
  const all = (): IRecordPreset[] => {
    presets = presets ?? loadRecordPresets(userDataDir, logger);
    return presets;
  };

  const fromWindow = (event: IpcMainInvokeEvent): boolean => {
    const window = getMainWindow();
    return (
      window !== null &&
      !window.isDestroyed() &&
      event.sender === window.webContents &&
      event.senderFrame === window.webContents.mainFrame
    );
  };

  /** Beside the music, where it can be written: said, never thrown. */
  const writeBeside = (preset: IRecordPreset): boolean => {
    const file = recordFileBeside(preset.record, getLibrary());
    // Never into a folder that is not there: the write makes the folders on
    // its way, and an album renamed since the Library last looked would come
    // back as an empty folder holding this one file.
    if (!file || !fs.existsSync(path.dirname(file))) {
      return false;
    }
    try {
      writeFileAtomically(file, JSON.stringify(preset, null, 2));
      return true;
    } catch (error) {
      logger.warn(
        `Record presets: nothing could be written beside the music (${String(error)}); kept in FluidEQ's own folder`,
      );
      return false;
    }
  };

  /** Only a file that is one of these is ever deleted. */
  const removeBeside = (preset: IRecordPreset): void => {
    const file = recordFileBeside(preset.record, getLibrary());
    if (!file) {
      return;
    }
    try {
      const there = readRecordPreset(JSON.parse(fs.readFileSync(file, 'utf8')));
      if (there?.id === preset.id) {
        fs.unlinkSync(file);
      }
    } catch {
      // Not there, or not one of FluidEQ's: left alone either way.
    }
  };

  ipcMain.handle(RECORD_PRESETS_LOAD, (event): IRecordPreset[] =>
    fromWindow(event) ? all() : [],
  );
  // `false` for what is not a record's preset: the bridge's replies carry
  // no null.
  ipcMain.handle(
    RECORD_PRESETS_PUT,
    (event, raw: unknown): IRecordPresetPut | false => {
      const preset = fromWindow(event) ? readRecordPreset(raw) : undefined;
      if (!preset) {
        return false;
      }
      const next = [preset, ...all().filter((one) => one.id !== preset.id)];
      saveRecordPresets(userDataDir, next);
      presets = next;
      return { preset, beside: writeBeside(preset) };
    },
  );
  /** A file beside the music as a preset of `here`, or nothing. */
  const readBeside = async (
    file: string,
    here: IRecordOf,
  ): Promise<IRecordPreset | undefined> => {
    const id = recordPresetId(here.kind, here.key);
    if (all().some((one) => one.id === id)) {
      return undefined;
    }
    try {
      const stats = await fs.promises.stat(file);
      if (!stats.isFile() || stats.size > RECORD_FILE_MAX_BYTES) {
        return undefined;
      }
      const raw: unknown = JSON.parse(await fs.promises.readFile(file, 'utf8'));
      const there = readRecordPreset(raw);
      return there?.record.kind === here.kind
        ? readRecordPreset({
            ...there,
            id,
            record: { ...here, name: there.record.name },
          })
        : undefined;
    } catch {
      // No file there, or not one of FluidEQ's.
      return undefined;
    }
  };
  /**
   * The presets found beside a song that FluidEQ's own folder does not hold:
   * the song's own and its album's, read from their files, taken into the
   * store and answered once. This is the music arriving with its sound - on
   * another computer, after a reinstall - so each is keyed again to THIS
   * Library's song and album, whose ids are its own. One already in the
   * store is not answered: it was taken before, and what the member did with
   * it since (forgot it, tuned it again) stands.
   *
   * Read without holding main up: every song that starts asks, and music on
   * a share that has gone to sleep answers in seconds.
   */
  ipcMain.handle(RECORD_PRESETS_BESIDE, async (event, trackId: unknown) => {
    const library = getLibrary();
    if (!fromWindow(event) || typeof trackId !== 'string' || !library) {
      return [];
    }
    const found = library.answer({ type: 'tracks', ids: [trackId] });
    const track = Array.isArray(found) ? found.find(isTrack) : undefined;
    if (!track) {
      return [];
    }
    const { dir, base } = path.parse(track.path);
    const album = albumKey(track);
    const beside: [string, IRecordOf][] = [
      [
        path.join(dir, `${base}${RECORD_SONG_FILE_END}`),
        { kind: 'song', key: trackId, name: '' },
      ],
      [
        path.join(dir, recordAlbumFileName(album)),
        { kind: 'album', key: album, name: '', trackId },
      ],
    ];
    const read = await Promise.all(
      beside.map(([file, here]) => readBeside(file, here)),
    );
    // Asked again of the store as it is now: a Keep, or another ask, may
    // have landed while the files were read.
    const taken = read.filter(
      (one): one is IRecordPreset =>
        one !== undefined && !all().some((held) => held.id === one.id),
    );
    if (taken.length > 0) {
      const next = [...taken, ...all()];
      saveRecordPresets(userDataDir, next);
      presets = next;
    }
    return taken;
  });
  ipcMain.handle(RECORD_PRESETS_REMOVE, (event, id: unknown): boolean => {
    if (!fromWindow(event) || typeof id !== 'string' || !isRecordPresetId(id)) {
      return false;
    }
    const gone = all().find((one) => one.id === id);
    if (!gone) {
      return false;
    }
    const next = all().filter((one) => one.id !== id);
    saveRecordPresets(userDataDir, next);
    presets = next;
    removeBeside(gone);
    return true;
  });

  return {
    dispose: () =>
      [
        RECORD_PRESETS_LOAD,
        RECORD_PRESETS_PUT,
        RECORD_PRESETS_BESIDE,
        RECORD_PRESETS_REMOVE,
      ].forEach((channel) => ipcMain.removeHandler(channel)),
  };
};

export default registerRecordPresetsIpc;
