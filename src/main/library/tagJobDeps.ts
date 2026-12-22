/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a tag job is given from outside — the Library, the player's hold on
 * its files, where lyrics and undo live, who is told — and the two small
 * rules every step of one shares (`tagJobs.ts`).
 */

import fs from 'fs';
import type {
  ITagJobState,
  ITagTrackMove,
} from '../../common/library/tagFields';
import type { ILibraryStore } from './libraryStore';
import type { IValidatedEdit } from './tagApply';
import type { TStoreArtwork } from './tagReindex';

/** A song's file, by the three things its Karaoke work is kept by. */
export interface ISongFileFacts {
  path: string;
  size: number;
  mtimeMs: number;
}

export interface ITagJobDeps {
  store: ILibraryStore;
  undoRoot: string;
  storeArtwork: TStoreArtwork;
  /** The Library changed: the window asks again for what it shows. */
  announce: () => void;
  send: (state: ITagJobState) => void;
  /**
   * Lets go of a file FluidEQ's own player holds open — the next track,
   * readied for a gapless start, or the song playing, paused for the write
   * — so its tags can be written, and answers what puts it back afterwards,
   * from where the write left the file. Without it the file read as "open
   * in another program" (Ivan, 2026-11-16), and the song playing waited for
   * its end (until 2026-12-05).
   */
  releaseFile?: (
    filePath: string,
  ) => Promise<(movedTo?: string) => Promise<void>>;
  /** FluidEQ's own lyrics folder, whose copies follow a renamed song. */
  lyricsStoreDir: string;
  /** Songs renamed, or named back by Undo: known by new ids from now. */
  onMoved: (moves: readonly ITagTrackMove[]) => void;
  /**
   * A song's file is another size, time or name than it was. Waited for, so
   * what is kept by those three is already where the window will look for it
   * when it hears of the change.
   */
  onFileChanged?: (
    before: ISongFileFacts,
    after: ISongFileFacts,
  ) => Promise<void>;
}

const factsOf = async (path: string): Promise<ISongFileFacts | undefined> => {
  try {
    const { size, mtimeMs } = await fs.promises.stat(path);
    return { path, size, mtimeMs };
  } catch {
    return undefined;
  }
};

/** True when an edit changes anything inside the file, not only its name. */
export const changesTags = (edit: IValidatedEdit): boolean =>
  Object.keys(edit.fields).length > 0 ||
  edit.extras.length > 0 ||
  edit.cover !== undefined ||
  edit.id3v2Version !== undefined ||
  edit.keepId3v1 !== undefined;

/**
 * The player's hold let go around one write, and given back after it —
 * from the file's new name when `movedTo` reads one from what the write
 * answered. What is kept by the file's name, size and time is told of the
 * change here too, since every write passes through.
 */
export const withReleased = async <T>(
  deps: ITagJobDeps,
  filePath: string,
  write: () => Promise<T>,
  movedTo?: (outcome: T) => string | undefined,
): Promise<T> => {
  const putBack = deps.releaseFile
    ? await deps.releaseFile(filePath).catch(() => undefined)
    : undefined;
  const before = await factsOf(filePath);
  let at: string | undefined;
  try {
    const outcome = await write();
    at = movedTo?.(outcome);
    const after = await factsOf(at ?? filePath);
    if (
      before &&
      after &&
      (before.path !== after.path ||
        before.size !== after.size ||
        before.mtimeMs !== after.mtimeMs)
    ) {
      await deps.onFileChanged?.(before, after);
    }
    return outcome;
  } finally {
    await putBack?.(at).catch(() => undefined);
  }
};
