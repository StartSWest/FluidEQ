/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { app, ipcMain } from 'electron';
import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { scheduleWriteOperation } from './asyncWriter';
import {
  type IKaraokeAudioFacts,
  karaokeSongKeyOfFacts,
  keptStemsKey,
} from './karaokeSongMoves';

/**
 * A separated song's two stems on disk: written, read back, and kept with
 * their song. Apart from the separation itself, which loads the inference
 * runtime, because the Library moves stems and separates nothing.
 */

/** Where separated songs' stems are kept, two WAVs per song. */
export const karaokeStemsDir = () =>
  path.join(app.getPath('userData'), 'karaoke-stems');

/** Where the two stems saved under this very key live, there or not. */
const stemFilesAt = (key: unknown) => {
  const dir = karaokeStemsDir();
  const safe = String(key)
    .replace(/[^a-z0-9-]/gi, '_')
    .slice(0, 80);
  return {
    dir,
    vocals: path.join(dir, `${safe}-vocals.wav`),
    instrumental: path.join(dir, `${safe}-instrumental.wav`),
  };
};

/** Where one song's two stems live now, whatever key it is asked for by. */
const stemFiles = (key: unknown) =>
  stemFilesAt(
    keptStemsKey(String(key), (id) => fs.existsSync(stemFilesAt(id).vocals)),
  );

/**
 * A song's stems follow its file to its new name, size and time: they are of
 * the sound, which a tag never touches, and forty seconds of work to make
 * again. Behind a save of either still on its way.
 */
export const moveKaraokeStems = async (
  from: IKaraokeAudioFacts,
  to: IKaraokeAudioFacts,
): Promise<void> => {
  const source = stemFiles(karaokeSongKeyOfFacts(from));
  const target = stemFilesAt(karaokeSongKeyOfFacts(to));
  const move = (one: string, other: string) =>
    one === other
      ? Promise.resolve()
      : scheduleWriteOperation(one, async () => {
          if (!fs.existsSync(one) || fs.existsSync(other)) {
            return;
          }
          try {
            await fs.promises.rename(one, other);
          } catch {
            // Playing: the Library's player holds both open, and Windows
            // renames neither. They can be read, so the song gets a copy,
            // whole or not at all; left behind, it counted as never split.
            const temporary = `${other}.${process.pid}-${randomUUID()}.tmp`;
            try {
              await fs.promises.copyFile(one, temporary);
              await fs.promises.rename(temporary, other);
            } finally {
              await fs.promises.rm(temporary, { force: true });
            }
          }
        });
  await Promise.all([
    move(source.vocals, target.vocals),
    move(source.instrumental, target.instrumental),
  ]);
};

/**
 * One stem, written beside its file and renamed over it, so a stem is never
 * half there.
 *
 * In turn with any other save of the same file, and inside the quit's wait
 * (`scheduleWriteOperation`, `flushPendingWrites`): stems used to be written
 * synchronously, which a quit right after a split could not cut short, and an
 * asynchronous write it could. Its temporary is named the way `asyncWriter`
 * names its own, so one left by a run killed mid-write — End task, a crash, a
 * power cut — is swept at the next launch (`sweepAbandonedWrites`) instead of
 * staying behind, tens of megabytes at a time.
 */
const writeStem = (file: string, bytes: ArrayBuffer): Promise<void> =>
  scheduleWriteOperation(file, async () => {
    const temporary = `${file}.${process.pid}-${randomUUID()}.tmp`;
    try {
      await fs.promises.writeFile(temporary, Buffer.from(bytes));
      await fs.promises.rename(temporary, file);
    } finally {
      await fs.promises.rm(temporary, { force: true });
    }
  });

const isMissingFile = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code: unknown }).code === 'ENOENT';

/** Wire the stems' channels; called with the separation's own. */
export const registerKaraokeStems = () => {
  // The stems a split produces are kept on disk and handed back on the next
  // launch, so a refresh does not cost forty seconds of GPU work the machine
  // already did. Keyed by the song's stable id; two WAVs per song — tens of
  // megabytes each for a long one, which is why they are written and read
  // without holding main while the disk works.
  ipcMain.handle(
    'karaoke-stems-save',
    async (
      _event,
      request: { key: string; vocals: ArrayBuffer; instrumental: ArrayBuffer },
    ) => {
      const files = stemFiles(request.key);
      await fs.promises.mkdir(files.dir, { recursive: true });
      await Promise.all([
        writeStem(files.vocals, request.vocals),
        writeStem(files.instrumental, request.instrumental),
      ]);
    },
  );
  // Where a song's two stems are on disk, for the Library's native player to
  // open, and only once both are whole there: a stem is written beside
  // itself and renamed over (`writeStem`), so a file found is a file done.
  ipcMain.handle('karaoke-stems-paths', async (_event, key: unknown) => {
    const files = stemFiles(key);
    try {
      await Promise.all([
        fs.promises.access(files.vocals),
        fs.promises.access(files.instrumental),
      ]);
      return { vocals: files.vocals, instrumental: files.instrumental };
    } catch {
      return null;
    }
  });
  ipcMain.handle('karaoke-stems-load', async (_event, key: string) => {
    const files = stemFiles(key);
    try {
      const [vocals, instrumental] = await Promise.all([
        fs.promises.readFile(files.vocals),
        fs.promises.readFile(files.instrumental),
      ]);
      return { vocals, instrumental };
    } catch (error) {
      // A song with either stem missing has not been split here; anything
      // else is a failure the window is told about.
      if (isMissingFile(error)) {
        return null;
      }
      throw error;
    }
  });
};
