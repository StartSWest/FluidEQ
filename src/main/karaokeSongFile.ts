/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import {
  KARAOKE_AUDIO_EXTENSIONS,
  karaokeFileBaseName,
  karaokeFileExtension,
} from '../common/karaoke/fileTypes';
import { KARAOKE_SESSION_FILENAME } from './karaokeSession';
import { isLocalRendererPath } from './rendererPaths';

/**
 * A Karaoke song's own audio file, found from the song's id (Ivan,
 * 2026-12-11: "it is karaoke ... still we have the files and we can do
 * something similar to lib"). Tune with AI measures it as it measures a
 * Library song, and a song's own preset is written beside it.
 *
 * Never a path the window names: the Karaoke's saved session is the list of
 * its files, as the Library's index is of the Library's, and only a file of
 * that list is answered. A song's id is its audio file's name, size and
 * time (`karaokeSongIdForFile`), so the file is the one of the list with
 * that name and that size; where two share both, the nearer time.
 */

export interface IKaraokeSongFile {
  file: string;
  /** The file's own name: what the Karaoke shows for a song with no tags. */
  title: string;
}

/** Most of a session read here: the Karaoke's own cap. */
const MOST_FILES = 5_000;
/** A session is a list of paths; one far larger is not one of FluidEQ's. */
const MOST_SESSION_BYTES = 8 * 1024 * 1024;

const AUDIO = new Set<string>(KARAOKE_AUDIO_EXTENSIONS);

/** `name-size-time`, the name itself holding dashes of its own. */
const SONG_ID = /^(.+)-(\d+)-(\d+)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The local audio paths the saved session lists. */
const sessionAudioPaths = async (userDataDir: string): Promise<string[]> => {
  const file = path.join(userDataDir, KARAOKE_SESSION_FILENAME);
  try {
    const stats = await fs.promises.stat(file);
    if (!stats.isFile() || stats.size > MOST_SESSION_BYTES) {
      return [];
    }
    const raw: unknown = JSON.parse(await fs.promises.readFile(file, 'utf8'));
    const files = isRecord(raw) && Array.isArray(raw.files) ? raw.files : [];
    return files
      .slice(0, MOST_FILES)
      .map((one: unknown) => (isRecord(one) ? one.localPath : undefined))
      .filter(
        (one): one is string =>
          isLocalRendererPath(one) &&
          path.isAbsolute(one) &&
          AUDIO.has(karaokeFileExtension(one)),
      );
  } catch {
    // No session saved, or not one this FluidEQ can read: no Karaoke files.
    return [];
  }
};

const findKaraokeSongFile = async (
  userDataDir: string,
  songId: string,
): Promise<IKaraokeSongFile | undefined> => {
  const parts = SONG_ID.exec(songId);
  if (!parts) {
    return undefined;
  }
  const [, base, size, time] = parts;
  const named = (await sessionAudioPaths(userDataDir)).filter(
    (one) => karaokeFileBaseName(path.basename(one)) === base,
  );
  const sized = await Promise.all(
    named.map(async (one) => {
      try {
        const stats = await fs.promises.stat(one);
        return stats.isFile() && stats.size === Number(size)
          ? { file: one, off: Math.abs(stats.mtimeMs - Number(time)) }
          : undefined;
      } catch {
        // Moved or deleted since the session was saved.
        return undefined;
      }
    }),
  );
  const [nearest] = sized
    .filter((one) => one !== undefined)
    .sort((a, b) => a.off - b.off);
  return nearest
    ? { file: nearest.file, title: path.parse(nearest.file).name }
    : undefined;
};

export default findKaraokeSongFile;
