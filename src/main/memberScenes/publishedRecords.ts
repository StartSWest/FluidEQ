/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { PREVIEW_FILE } from '../../common/memberScenes';
import type { IScenePack } from '../../common/scenePacks';
import writeFileAtomically from '../atomicWrite';

/**
 * Which version of each project was last published from this computer, and
 * what its folder held at that moment (Ivan, 2026-11-08: "show in the list
 * published if last version is on the lib on the server ... and no more
 * changes were made"). The gallery says what is live; only this can say
 * whether the folder still holds exactly what went out.
 *
 * The folder is judged whole, not the files `pack.json` names: a scene's
 * files are named in more than one place (its world's models are listed in
 * the world, which may be a file of its own), and a change anywhere in the
 * scene's folder - a new picture, an edit - is a change the member made
 * since publishing. Names starting with a dot are not the scene's: a tool's
 * own folder, the system's. Nor is the picture FluidEQ draws there each time
 * the project is opened: counted, it marked a scene "Changed" for having
 * been looked at (2026-12-10).
 */

export interface IPublishedRecord {
  sceneId: string;
  version: number;
  /**
   * The folder's files, by path, size and time written, at that moment;
   * empty when the folder did not hold that version then.
   */
  fingerprint: string;
  /**
   * The scene itself as it went out (`sceneSha256`): what the folder is
   * compared with once a file in it moved, and what makes the record certain.
   * Absent from a record made before 2026-12-21. FluidWallpapers' records
   * name it the same.
   */
  packSha256?: string;
}

/** What is known of the scene a record is made for. */
export interface IRecordedScene {
  packSha256?: string;
  /** False when the folder is known to hold something else by now. */
  isHeld?: boolean;
}

export interface IProjectPublished {
  sceneId: string;
  version: number;
  /** The folder holds exactly what it held when this version went out. */
  unchanged: boolean;
}

/** Past this many entries the walk stops: a folder that size is no scene. */
const MAX_ENTRIES = 4000;
const MAX_DEPTH = 4;

const lineOf = (folder: string, full: string, stats: fs.Stats) =>
  `${path.relative(folder, full)}\t${stats.size}\t${Math.round(stats.mtimeMs)}`;

/** FluidEQ's own picture in the folder, which is not the scene's. */
const isPicture = (line: string) => line.startsWith(`${PREVIEW_FILE}\t`);

const hashOf = (lines: string[]) =>
  createHash('sha256').update(lines.sort().join('\n')).digest('hex');

/** Whether a walk goes into an entry: never a dot-name, never a link. */
const walked = (entry: fs.Dirent) =>
  !entry.name.startsWith('.') && !entry.isSymbolicLink();

/**
 * What a folder holds, as one hash of each file's path, size and time; read
 * here at once, for the one folder a publication just went out from.
 */
export const folderFingerprint = (folder: string): string | undefined => {
  const lines: string[] = [];
  const walk = (dir: string, depth: number) => {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
      if (!walked(entry) || lines.length > MAX_ENTRIES) {
        return;
      }
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (depth < MAX_DEPTH) {
          walk(full, depth + 1);
        }
      } else if (entry.isFile()) {
        lines.push(lineOf(folder, full, fs.statSync(full)));
      }
    });
  };
  try {
    walk(folder, 0);
  } catch {
    return undefined;
  }
  return hashOf(lines.filter((line) => !isPicture(line)));
};

/**
 * A folder's files, read without holding FluidEQ up: on a OneDrive folder
 * each file costs about 0.1 ms, and the project list's 52 folders took 330 ms
 * read at once - on every save of the open scene.
 */
const readLines = async (folder: string): Promise<string[] | undefined> => {
  const lines: string[] = [];
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (lines.length > MAX_ENTRIES) {
      return;
    }
    const entries = await fs.promises.readdir(dir, { withFileTypes: true });
    await Promise.all(
      entries.filter(walked).map(async (entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (depth < MAX_DEPTH) {
            await walk(full, depth + 1);
          }
        } else if (entry.isFile() && lines.length <= MAX_ENTRIES) {
          lines.push(lineOf(folder, full, await fs.promises.stat(full)));
        }
      }),
    );
  };
  try {
    await walk(folder, 0);
  } catch {
    return undefined;
  }
  return lines;
};

/** `folderFingerprint`, read without holding FluidEQ up (`readLines`). */
export const readFolderFingerprint = async (
  folder: string,
): Promise<string | undefined> => {
  const lines = await readLines(folder);
  return lines && hashOf(lines.filter((line) => !isPicture(line)));
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const SHA256 = /^[0-9a-f]{64}$/;

const readRecord = (raw: unknown): IPublishedRecord | undefined =>
  isRecord(raw) &&
  typeof raw.sceneId === 'string' &&
  typeof raw.version === 'number' &&
  Number.isSafeInteger(raw.version) &&
  typeof raw.fingerprint === 'string'
    ? {
        sceneId: raw.sceneId,
        version: raw.version,
        fingerprint: raw.fingerprint,
        ...(typeof raw.packSha256 === 'string' && SHA256.test(raw.packSha256)
          ? { packSha256: raw.packSha256 }
          : {}),
      }
    : undefined;

/** One folder, however its path is spelled. */
export const folderKey = (folder: string) => {
  const resolved = path.resolve(folder);
  return process.platform === 'win32' ? resolved.toLowerCase() : resolved;
};

export const createPublishedRecords = (
  userDataDir: string,
  logger?: { warn(message: string): void },
) => {
  const file = path.join(userDataDir, 'studio-published.json');
  const read = (): Record<string, IPublishedRecord> => {
    try {
      const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (!isRecord(raw)) {
        return {};
      }
      return Object.fromEntries(
        Object.entries(raw).flatMap(([key, value]) => {
          const one = readRecord(value);
          return one ? [[key, one]] : [];
        }),
      );
    } catch {
      return {};
    }
  };
  let records = read();
  const keep = () => {
    try {
      writeFileAtomically(file, JSON.stringify(records), 0o600);
    } catch (error) {
      logger?.warn(`The published folder could not be kept: ${String(error)}`);
    }
  };

  return {
    /**
     * A version went out from this folder: what it holds now is it, unless
     * `isHeld` says otherwise. Never throws: the publication stands whether
     * or not this is kept.
     */
    record: (
      folder: string,
      sceneId: string,
      version: number,
      { packSha256, isHeld = true }: IRecordedScene = {},
    ) => {
      const fingerprint = isHeld ? folderFingerprint(folder) : '';
      if (fingerprint === undefined) {
        return;
      }
      records = {
        ...records,
        [folderKey(folder)]: {
          sceneId,
          version,
          fingerprint,
          ...(packSha256 ? { packSha256 } : {}),
        },
      };
      keep();
    },

    /** The record itself, as kept. */
    of: (folder: string): IPublishedRecord | undefined =>
      records[folderKey(folder)],

    /** Takes back a record that cannot be stood by. */
    forget: (folder: string) => {
      const { [folderKey(folder)]: _gone, ...rest } = records;
      records = rest;
      keep();
    },

    /** Whether a version of the scene in this folder went out, as known here. */
    has: (folder: string): boolean => records[folderKey(folder)] !== undefined,

    /**
     * What was last published from this folder and whether it is still what
     * the folder holds; nothing for a folder never published from here.
     */
    stateOf: async (folder: string): Promise<IProjectPublished | undefined> => {
      const one = records[folderKey(folder)];
      if (!one) {
        return undefined;
      }
      const lines = await readLines(folder);
      return {
        sceneId: one.sceneId,
        version: one.version,
        // A record made before 2026-12-10 counted the picture too.
        unchanged:
          lines !== undefined &&
          (hashOf(lines.filter((line) => !isPicture(line))) ===
            one.fingerprint ||
            hashOf(lines) === one.fingerprint),
      };
    },
  };
};

/**
 * A scene just went out from `folder`: the pack exactly as sent, and the
 * folder's fingerprint as it was read for it.
 */
export type TRecordPublished = (
  folder: string,
  pack: IScenePack,
  fingerprint: string | undefined,
) => void;

/**
 * Records a publication. The notes are stamped with the moment first, so the
 * folder recorded is the folder as it now stays; a folder written while the
 * scene was being sent does not hold what went out, and is asked about again.
 */
export const createPublicationRecorder =
  ({
    records,
    hashOfScene,
    stampNotes,
    askAgain,
  }: {
    records: Pick<TPublishedRecords, 'record'>;
    hashOfScene: (pack: IScenePack) => string | undefined;
    stampNotes: (folder: string) => void;
    askAgain: () => void;
  }): TRecordPublished =>
  (folder, pack, fingerprint) => {
    const isHeld =
      fingerprint !== undefined && folderFingerprint(folder) === fingerprint;
    stampNotes(folder);
    records.record(folder, pack.id, pack.version, {
      packSha256: hashOfScene(pack),
      isHeld,
    });
    if (!isHeld) {
      askAgain();
    }
  };

export type TPublishedRecords = ReturnType<typeof createPublishedRecords>;
