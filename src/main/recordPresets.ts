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
import { karaokeSongIdOf } from '../common/soundChat/soundPlaying';
import writeFileAtomically from './atomicWrite';
import type { IKaraokeSongFile } from './karaokeSongFile';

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
 * says that file is one of its songs - or, for a Karaoke song, when the
 * Karaoke's own saved list does (`karaokeSongFile.ts`). A song another
 * program plays has no file here, and its preset is in FluidEQ's folder
 * alone.
 */

interface ILibraryAnswers {
  answer(request: { type: 'tracks'; ids: readonly string[] }): unknown;
}

export interface IRecordPresetsDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  /** The Library, once it is open. */
  getLibrary: () => ILibraryAnswers | undefined;
  /** A Karaoke song's own file, by the Karaoke's id for the song. */
  karaokeFile: (songId: string) => Promise<IKaraokeSongFile | undefined>;
  logger: {
    warn(message: string, ...details: unknown[]): void;
    error(message: string, ...details: unknown[]): void;
  };
}

const isTrack = (value: unknown): value is ILibraryTrack =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { path?: unknown }).path === 'string';

/** A song's own file beside it, under the song file's whole name, its
 * ending included: `song.mp3` and `song.flac` in one folder are two songs,
 * and shared one file. */
const songFileBeside = (song: string): string => {
  const { dir, base } = path.parse(song);
  return path.join(dir, `${base}${RECORD_SONG_FILE_END}`);
};

/** The file beside the music for a Library `record`, or nothing where the
 * Library does not know the song it stands beside. */
export const recordFileBeside = (
  record: IRecordOf,
  library: ILibraryAnswers | undefined,
): string | undefined => {
  const trackId = record.kind === 'song' ? record.key : record.trackId;
  if (record.player !== undefined || !trackId || !library) {
    return undefined;
  }
  const found = library.answer({ type: 'tracks', ids: [trackId] });
  const track = Array.isArray(found) ? found.find(isTrack) : undefined;
  if (!track) {
    return undefined;
  }
  return record.kind === 'song'
    ? songFileBeside(track.path)
    : path.join(path.dirname(track.path), recordAlbumFileName(record.key));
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
  karaokeFile,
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

  /** A Karaoke song's file beside it, where the Karaoke still has it. */
  const karaokeFileBeside = async (
    record: IRecordOf,
  ): Promise<string | undefined> => {
    const songId = karaokeSongIdOf(record.key);
    const found = songId === undefined ? undefined : await karaokeFile(songId);
    return found ? songFileBeside(found.file) : undefined;
  };

  /** Beside the music, where it can be written: said, never thrown. */
  const writeBesideAt = (
    preset: IRecordPreset,
    file: string | undefined,
  ): boolean => {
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

  /**
   * Beside the music: a Library record's at once, as it always was, a
   * Karaoke song's once its file is found; another program's song has no
   * file to stand beside.
   */
  const writeBeside = (preset: IRecordPreset): boolean | Promise<boolean> => {
    const { player } = preset.record;
    if (player === 'karaoke') {
      return karaokeFileBeside(preset.record).then((file) =>
        writeBesideAt(preset, file),
      );
    }
    return player === undefined
      ? writeBesideAt(preset, recordFileBeside(preset.record, getLibrary()))
      : false;
  };

  /** Only a file that is one of these is ever deleted. */
  const removeBesideAt = (preset: IRecordPreset, file: string | undefined) => {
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

  const removeBeside = (preset: IRecordPreset): void => {
    if (preset.record.player === 'karaoke') {
      karaokeFileBeside(preset.record)
        .then((file) => removeBesideAt(preset, file))
        .catch((error: unknown) =>
          logger.warn(`Record presets: ${String(error)}`),
        );
      return;
    }
    removeBesideAt(preset, recordFileBeside(preset.record, getLibrary()));
  };

  ipcMain.handle(RECORD_PRESETS_LOAD, (event): IRecordPreset[] =>
    fromWindow(event) ? all() : [],
  );
  // `false` for what is not a record's preset: the bridge's replies carry
  // no null.
  ipcMain.handle(
    RECORD_PRESETS_PUT,
    (
      event,
      raw: unknown,
    ): IRecordPresetPut | false | Promise<IRecordPresetPut> => {
      const preset = fromWindow(event) ? readRecordPreset(raw) : undefined;
      if (!preset) {
        return false;
      }
      const next = [preset, ...all().filter((one) => one.id !== preset.id)];
      saveRecordPresets(userDataDir, next);
      presets = next;
      const beside = writeBeside(preset);
      return typeof beside === 'boolean'
        ? { preset, beside }
        : beside.then((written) => ({ preset, beside: written }));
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
   *
   * Asked with a Library track id, or with `{ karaoke }`, a Karaoke song's
   * key: a Karaoke song has a song's file beside it, and no album.
   */
  const besideOf = async (asked: unknown): Promise<[string, IRecordOf][]> => {
    if (typeof asked === 'object' && asked !== null) {
      const { karaoke } = asked as { karaoke?: unknown };
      const here: IRecordOf | undefined =
        typeof karaoke === 'string'
          ? { kind: 'song', key: karaoke, name: '', player: 'karaoke' }
          : undefined;
      const file = here ? await karaokeFileBeside(here) : undefined;
      return here && file ? [[file, here]] : [];
    }
    const library = getLibrary();
    if (typeof asked !== 'string' || !library) {
      return [];
    }
    const found = library.answer({ type: 'tracks', ids: [asked] });
    const track = Array.isArray(found) ? found.find(isTrack) : undefined;
    if (!track) {
      return [];
    }
    const album = albumKey(track);
    return [
      [songFileBeside(track.path), { kind: 'song', key: asked, name: '' }],
      [
        path.join(path.dirname(track.path), recordAlbumFileName(album)),
        { kind: 'album', key: album, name: '', trackId: asked },
      ],
    ];
  };
  ipcMain.handle(RECORD_PRESETS_BESIDE, async (event, asked: unknown) => {
    if (!fromWindow(event)) {
      return [];
    }
    const beside = await besideOf(asked);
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
