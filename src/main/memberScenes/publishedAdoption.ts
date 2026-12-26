/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  parseScenePackPayload,
  type IScenePack,
} from '../../common/scenePacks';
import { canonicalPreviewPayload } from '../../common/scenePreviewPayload';
import storedScenePack from '../../common/sceneStoredPack';
import { readProject } from './project';
import writeFileAtomically from '../atomicWrite';
import {
  folderKey,
  readFolderFingerprint,
  type TPublishedRecords,
} from './publishedRecords';
import type { IHeldPublication } from './heldPublications';

/**
 * A project published before this computer kept a record of it, recognised
 * by what it holds (Ivan, 2026-11-08: "it needs to show always if the current
 * version on the studio matches the lib one"). The record is written when a
 * publication goes out, so every scene published before records existed - and
 * every one published from another computer - had none and was never marked.
 *
 * What went out is already on this computer: a maker's own publications come
 * back to it, FluidEQ's own in the scene store and a member's in the looks.
 * A project whose `pack.json` names that version, and whose scene is that
 * version's scene, is that publication; it is recorded as if it had just gone
 * out from here. Nothing is downloaded, and a project is read whole only when
 * a copy at its own version is held.
 *
 * Both sides are compared as the signing service sees a scene
 * (`canonicalPreviewPayload`: comments and a world's editor-only node names
 * do not count) after the same parse a held copy went through, so a field the
 * parse settles one way on one side cannot differ on the other.
 *
 * A record is only as good as what it was made from. One made as a version
 * went out, or from a signed copy of it, keeps the scene's hash and is
 * certain: a scene changed and put back is published again. One made by 3.0
 * may hold a scene that never went out: a setting let go of in the Studio
 * keeps the scene in the looks too, and 3.0 took that copy for the
 * publication, so a changed scene read as published from the next switch of
 * scene on (a maker's report, 2026-12-21). Such a record is not stood by
 * while the looks hold a copy from the bench; the gallery's own copy, which
 * the Studio reads as the project opens, then settles it (`settle`).
 */

interface IPublishedAdoptionDeps {
  records: TPublishedRecords;
  /**
   * The copies this computer holds of `sceneId` at `version`, as this account
   * may have published it: only the newest of each is looked at, and only
   * read whole once its version is the one asked for.
   */
  heldOf: (sceneId: string, version: number) => readonly IHeldPublication[];
  /** Whether the member's own copy of it came from their bench. */
  keptFromBench?: (sceneId: string, version: number) => boolean;
  /**
   * Where the folders compared and found to differ are kept, so a scene
   * edited since it went out is read whole once, not at every launch.
   */
  differsFile?: string;
  readPack?: (folder: string) => Promise<IScenePack | undefined>;
  logger?: { info(message: string): void; warn(message: string): void };
}

const readDiffers = (file: string | undefined) => {
  const differs = new Map<string, string>();
  if (!file) {
    return differs;
  }
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
      Object.entries(raw).forEach(([key, value]) => {
        if (typeof value === 'string') {
          differs.set(key, value);
        }
      });
    }
  } catch {
    // None kept yet: every candidate is compared once.
  }
  return differs;
};

const readPackOf = async (folder: string) => {
  const build = await readProject(folder);
  return build.ok ? build.pack : undefined;
};

/** The id and version a project's `pack.json` names, read alone. */
const headOf = async (folder: string) => {
  try {
    const raw: unknown = JSON.parse(
      await fs.promises.readFile(path.join(folder, 'pack.json'), 'utf8'),
    );
    if (
      typeof raw === 'object' &&
      raw !== null &&
      'id' in raw &&
      'version' in raw &&
      typeof raw.id === 'string' &&
      typeof raw.version === 'number' &&
      Number.isSafeInteger(raw.version)
    ) {
      return { id: raw.id, version: raw.version };
    }
  } catch {
    // No `pack.json` yet, or one mid-save: not a publication.
  }
  return undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * A scene as the signing service compares it; undefined if unreadable. Both
 * sides in the form a publication stores (`storedScenePack`): the gallery
 * keeps one set of window colours and no stops, so a Studio folder that
 * still holds its stops read as changed the moment it was published
 * ("differs from version 78 as published: windowColourStops", 2026-11-19).
 */
const sceneOf = (pack: IScenePack) => {
  try {
    const parsed = parseScenePackPayload(JSON.stringify(storedScenePack(pack)));
    return parsed
      ? canonicalPreviewPayload(storedScenePack(parsed))
      : undefined;
  } catch {
    return undefined;
  }
};

const sha256 = (text: string) =>
  createHash('sha256').update(text).digest('hex');

/**
 * A scene as it is compared, as one hash; undefined if unreadable. The very
 * hash its preview clip is stamped with (`previewPackSha256`), which is what
 * FluidWallpapers compares a project it takes over with: over the parsed
 * form instead, whose controls and window colours are laid out otherwise,
 * every untouched project would read as changed there.
 */
export const sceneSha256 = (pack: IScenePack): string | undefined => {
  const scene = sceneOf(pack);
  return scene === undefined ? undefined : sha256(scene);
};

/**
 * The parts of a scene that differ from a copy, for the log: an edit names
 * its file's part, and anything the comparison misses names itself.
 */
const partsApart = (scene: string, copy: string | undefined) => {
  if (copy === undefined) {
    return 'unreadable copy';
  }
  const a: unknown = JSON.parse(scene);
  const b: unknown = JSON.parse(copy);
  if (!isRecord(a) || !isRecord(b)) {
    return 'whole scene';
  }
  return [...new Set([...Object.keys(a), ...Object.keys(b)])]
    .filter((part) => JSON.stringify(a[part]) !== JSON.stringify(b[part]))
    .join(', ');
};

export const createPublishedAdoption = ({
  records,
  heldOf,
  keptFromBench = () => false,
  differsFile,
  readPack = readPackOf,
  logger,
}: IPublishedAdoptionDeps) => {
  /**
   * Folders already compared and found not to be a held publication, by
   * what they held then: compared again only once changed.
   */
  const differs = readDiffers(differsFile);
  const keepDiffers = () => {
    if (!differsFile) {
      return;
    }
    try {
      writeFileAtomically(
        differsFile,
        JSON.stringify(Object.fromEntries(differs)),
        0o600,
      );
    } catch (error) {
      logger?.warn(
        `The Studio's compared scenes could not be kept: ${String(error)}`,
      );
    }
  };

  /** The folder's scene, read whole; undefined when a save landed mid-read. */
  const readScene = async (folder: string, sceneId: string, before: string) => {
    const pack = await readPack(folder);
    const scene = pack && pack.id === sceneId ? sceneOf(pack) : undefined;
    // What was read must still be what the folder holds: a record would
    // otherwise keep a fingerprint the scene compared never had.
    return (await readFolderFingerprint(folder)) === before ? scene : undefined;
  };

  const differsNow = (key: string, fingerprint: string) => {
    differs.set(key, fingerprint);
    keepDiffers();
  };
  const differsNoMore = (key: string) => {
    if (differs.delete(key)) {
      keepDiffers();
    }
  };

  const adoptOne = async (folder: string): Promise<boolean> => {
    const head = await headOf(folder);
    if (!head) {
      return false;
    }
    const kept = records.of(folder);
    const one =
      kept?.sceneId === head.id && kept.version === head.version
        ? kept
        : undefined;
    const isMarked =
      one !== undefined && (await records.stateOf(folder))?.unchanged === true;
    const isDoubted =
      isMarked &&
      one.packSha256 === undefined &&
      keptFromBench(head.id, head.version);
    if (isMarked && !isDoubted) {
      return false;
    }
    const key = folderKey(folder);
    const before = await readFolderFingerprint(folder);
    // A version that went out meanwhile has a record of its own, made at
    // once and never waiting its turn: what was read here is about the last.
    if (
      !before ||
      records.of(folder) !== kept ||
      (!isDoubted && differs.get(key) === before)
    ) {
      return false;
    }
    const proof = one?.packSha256;
    const held = proof ? [] : heldOf(head.id, head.version);
    if (!proof && held.length === 0) {
      if (isDoubted) {
        records.forget(folder);
        logger?.info(
          `The Studio cannot say ${head.id} is version ${head.version} as published until the gallery is read.`,
        );
      }
      return isDoubted;
    }
    const scene = await readScene(folder, head.id, before);
    if (scene === undefined) {
      if (!isDoubted) {
        differsNow(key, before);
      }
      return false;
    }
    const copies = held.map(({ pack, signed }) => ({
      copy: sceneOf(pack),
      signed,
    }));
    const isSame = proof
      ? sha256(scene) === proof
      : copies.some(({ copy }) => copy === scene);
    // A record is certain once a signed copy of the version stands behind it.
    const signedCopy = copies.find(({ signed }) => signed)?.copy;
    const packSha256 =
      proof ?? (signedCopy === undefined ? undefined : sha256(signedCopy));
    if (!isSame) {
      logger?.info(
        `The Studio's ${head.id} differs from version ${head.version} as published${
          proof ? '' : `: ${partsApart(scene, copies[0]?.copy)}`
        }.`,
      );
      differsNow(key, before);
      if (isDoubted) {
        records.record(folder, head.id, head.version, {
          packSha256,
          isHeld: false,
        });
      }
      return isDoubted;
    }
    differsNoMore(key);
    records.record(folder, head.id, head.version, { packSha256 });
    logger?.info(
      `The Studio's ${head.id} is version ${head.version} as published.`,
    );
    return true;
  };

  const settleOne = async (
    folder: string,
    published: IScenePack,
  ): Promise<boolean> => {
    const head = await headOf(folder);
    const kept = records.of(folder);
    if (
      head?.id !== published.id ||
      head.version !== published.version ||
      // Certain already: a version's content never changes once it is out.
      (kept?.packSha256 !== undefined &&
        kept.sceneId === published.id &&
        kept.version === published.version)
    ) {
      return false;
    }
    const packSha256 = sceneSha256(published);
    const before = await readFolderFingerprint(folder);
    if (!packSha256 || !before) {
      return false;
    }
    const scene = await readScene(folder, head.id, before);
    if (records.of(folder) !== kept) {
      return false;
    }
    const isHeld = scene !== undefined && sha256(scene) === packSha256;
    records.record(folder, head.id, head.version, { packSha256, isHeld });
    differsNoMore(folderKey(folder));
    logger?.info(
      `The Studio's ${head.id} ${isHeld ? 'is' : 'differs from'} version ${head.version} as the gallery has it.`,
    );
    return true;
  };

  /**
   * One at a time: the list's pass and the gallery's answer land together as
   * a project opens, and a pass that read the record before the answer would
   * take back what the answer had just settled.
   */
  let turn: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const next = turn.then(work);
    turn = next.catch(() => undefined);
    return next;
  };

  return {
    /**
     * Records every folder that holds a publication held here; true when a
     * record moved. One folder at a time: each read is a whole scene.
     */
    adopt: (folders: readonly string[]): Promise<boolean> =>
      inTurn(() =>
        folders.reduce<Promise<boolean>>(async (sofar, folder) => {
          const any = await sofar;
          return (await adoptOne(folder)) || any;
        }, Promise.resolve(false)),
      ),
    /**
     * The gallery's own copy of the open project's scene, its signature
     * checked, compared with the folder; true when the record moved.
     */
    settle: (folder: string, published: IScenePack): Promise<boolean> =>
      inTurn(() => settleOne(folder, published)),
  };
};
