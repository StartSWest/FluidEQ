import { createHash, randomUUID } from 'crypto';
import { app, safeStorage } from 'electron';
import fs from 'fs';
import path from 'path';
import { FLUIDEQ_CREATOR_ID } from '../../common/plusGallery';
import {
  hasSceneParts,
  scenePartRefs,
  type IScenePartRef,
  type IScenePartsScene,
  type TPackPartsOf,
  type TScenePartsOf,
} from '../../common/sceneParts';
import { secureEncryptionAvailable } from '../encryptedJsonStore';
import { fetchSceneMedia, type ISceneMediaAuth } from './sceneMediaApi';

/**
 * The heavy parts of a scene that names them by reference
 * (`common/sceneParts.ts`), kept on this computer beside the scene's own
 * file, which holds only their hashes.
 *
 * Kept the way that file is (`sceneCacheFile.ts`): encrypted with the
 * system's key, since they are most of a scene somebody paid for. One folder
 * per scene and version. A new version's parts arrive before its file
 * replaces the old one, so the older ones go only once it has
 * (`dropOlderParts`): a scene only looked at in the gallery, or a download
 * cut half way, leaves the one in the looks whole. What was only looked at
 * and never added is held to a size (`trimPreviewedParts`).
 *
 * A part not here is never a bad scene. It is one whose download has not
 * finished, so nothing that reads a scene may delete it or mark it refused
 * for that (`waitsForSceneParts`); the next download brings what is missing.
 */

const DIRECTORY = 'scene-parts';
const AUTHOR = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SCENE = /^[a-z][a-z0-9-]{1,47}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The scene's folder, or nothing for a name that is not one. */
const sceneFolder = (
  authorId: string,
  sceneId: string,
  userDataDir?: string,
): string | undefined =>
  AUTHOR.test(authorId) && SCENE.test(sceneId)
    ? path.join(
        userDataDir ?? app.getPath('userData'),
        DIRECTORY,
        authorId,
        sceneId,
      )
    : undefined;

const partFile = (
  scene: IScenePartsScene,
  ref: IScenePartRef,
): string | undefined => {
  const folder = sceneFolder(scene.authorId, scene.sceneId);
  return folder && Number.isSafeInteger(scene.version)
    ? path.join(folder, String(scene.version), `${ref.sha256}.part`)
    : undefined;
};

const isPart = (bytes: Uint8Array, ref: IScenePartRef) =>
  bytes.length === ref.bytes &&
  createHash('sha256').update(bytes).digest('hex') === ref.sha256;

/** Reads a scene's parts from this computer, each held to its signed hash. */
export const scenePartsOf: TScenePartsOf = (scene) => (ref) => {
  const file = partFile(scene, ref);
  if (!file || !fs.existsSync(file) || !secureEncryptionAvailable()) {
    return undefined;
  }
  try {
    const bytes = Buffer.from(
      safeStorage.decryptString(fs.readFileSync(file)),
      'base64',
    );
    return isPart(bytes, ref) ? bytes.toString('base64') : undefined;
  } catch {
    // A key that is locked or a file that is damaged: not here, for now.
    return undefined;
  }
};

/** The same for FluidEQ's own scenes, whose pack names no author. */
export const officialPartsOf: TPackPartsOf = (sceneId, version) =>
  scenePartsOf({ authorId: FLUIDEQ_CREATOR_ID, sceneId, version });

const keepPart = (file: string, bytes: Uint8Array) => {
  if (!secureEncryptionAvailable()) {
    throw new Error('Secure scene storage is unavailable.');
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    fs.writeFileSync(
      temporary,
      safeStorage.encryptString(Buffer.from(bytes).toString('base64')),
      { mode: 0o600, flag: 'wx' },
    );
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
};

/**
 * Which parts a verified payload names, and of which scene: a member's scene
 * says its author, one of FluidEQ's own is the pack itself. Nothing for a
 * payload that carries every byte, which is told by its text alone: parsing
 * ten megabytes again only to learn that would cost every scene.
 */
const partsNamedBy = (
  payload: string,
): { scene: IScenePartsScene; refs: IScenePartRef[] } | undefined => {
  if (!payload.includes('"schema":2')) {
    return undefined;
  }
  let raw: unknown;
  try {
    raw = JSON.parse(payload);
  } catch {
    return undefined;
  }
  if (!isRecord(raw)) {
    return undefined;
  }
  const member = raw.kind === 'member-scene';
  const pack = member ? raw.pack : raw;
  const author = member && isRecord(raw.author) ? raw.author.id : undefined;
  const authorId = member ? author : FLUIDEQ_CREATOR_ID;
  return hasSceneParts(pack) &&
    typeof authorId === 'string' &&
    typeof pack.id === 'string' &&
    typeof pack.version === 'number'
    ? {
        scene: {
          authorId: authorId.toLowerCase(),
          sceneId: pack.id,
          version: pack.version,
        },
        refs: scenePartRefs(pack),
      }
    : undefined;
};

/** Whether a verified payload is only waiting for parts not here yet. */
export const waitsForSceneParts = (payload: string): boolean => {
  const named = partsNamedBy(payload);
  if (!named) {
    return false;
  }
  const read = scenePartsOf(named.scene);
  return named.refs.some((ref) => read(ref) === undefined);
};

/** The parts of every version before `version`, which has taken their place. */
export const dropOlderParts = (
  userDataDir: string,
  { authorId, sceneId, version }: IScenePartsScene,
): void => {
  const folder = sceneFolder(authorId, sceneId, userDataDir);
  if (!folder || !fs.existsSync(folder)) {
    return;
  }
  fs.readdirSync(folder)
    .filter((name) => /^[1-9][0-9]*$/.test(name) && Number(name) < version)
    .forEach((name) =>
      fs.rmSync(path.join(folder, name), { recursive: true, force: true }),
    );
};

/** As much as the scene files of the previews keep (`ownedSceneCache.ts`). */
export const PREVIEWED_PARTS_BYTES = 256 * 1024 * 1024;

const foldersIn = (directory: string): string[] => {
  try {
    return fs
      .readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
};

/** The bytes of one scene's parts, and when the last of them came. */
const weightOf = (folder: string) =>
  foldersIn(folder)
    .flatMap((version) => {
      const at = path.join(folder, version);
      return fs
        .readdirSync(at)
        .map((name) => fs.lstatSync(path.join(at, name)));
    })
    .reduce(
      (sum, { size, mtimeMs }) => ({
        bytes: sum.bytes + size,
        at: Math.max(sum.at, mtimeMs),
      }),
      { bytes: 0, at: 0 },
    );

/**
 * Holds the parts of scenes looked at and never added to `maxBytes`, the
 * ones brought longest ago going first. A scene in the looks takes its own
 * with it when it leaves (`forgetSceneParts`); these had nothing to take
 * them away and stayed for good. At launch, by the store of FluidEQ's own
 * scenes and by the one of its members', each for its authors.
 */
export const trimPreviewedParts = (
  userDataDir: string,
  isOfficial: boolean,
  isInstalled: (authorId: string, sceneId: string) => boolean,
  maxBytes = PREVIEWED_PARTS_BYTES,
): void => {
  try {
    const root = path.join(userDataDir, DIRECTORY);
    const looked = foldersIn(root)
      .filter((author) => (author === FLUIDEQ_CREATOR_ID) === isOfficial)
      .flatMap((author) =>
        foldersIn(path.join(root, author))
          .filter((scene) => !isInstalled(author, scene))
          .map((scene) => {
            const folder = path.join(root, author, scene);
            return { folder, ...weightOf(folder) };
          }),
      )
      .sort((a, b) => b.at - a.at);
    let kept = 0;
    looked.forEach(({ folder, bytes }) => {
      kept += bytes;
      if (kept > maxBytes) {
        fs.rmSync(folder, { recursive: true, force: true });
      }
    });
  } catch (error) {
    // Room not given back this time; the scenes are as they were.
    console.error('Trimming the parts of scenes looked at', error);
  }
};

/**
 * Brings every part a verified payload names that is not here yet, one at a
 * time so memory holds one, straight from R2: there is no older path to fall
 * back to. True once all of them are here, and at once for a scene that
 * carries every byte. What arrived before a failure stays, so the next try
 * asks only for the rest.
 */
export const bringSceneParts = async (
  auth: ISceneMediaAuth,
  payload: string,
  signal?: AbortSignal,
): Promise<boolean> => {
  const named = partsNamedBy(payload);
  if (!named) {
    return true;
  }
  const { scene, refs } = named;
  const read = scenePartsOf(scene);
  const bring = async (ref: IScenePartRef): Promise<boolean> => {
    const file = partFile(scene, ref);
    if (!file) {
      return false;
    }
    if (read(ref) !== undefined) {
      return true;
    }
    const outcome = await fetchSceneMedia(
      auth,
      { part: `${scene.authorId}/${scene.sceneId}/${ref.id}` },
      ref.bytes,
      signal,
    );
    if (outcome.kind !== 'bytes' || !isPart(outcome.bytes, ref)) {
      return false;
    }
    keepPart(file, outcome.bytes);
    return true;
  };
  try {
    return await refs.reduce<Promise<boolean>>(
      async (sofar, ref) => (await sofar) && bring(ref),
      Promise.resolve(true),
    );
  } catch (error) {
    console.error('Keeping the parts of a scene', error);
    return false;
  }
};

/** A scene taken off this computer takes its parts with it. */
export const forgetSceneParts = (
  userDataDir: string,
  authorId: string,
  sceneId: string,
): void => {
  const folder = sceneFolder(authorId, sceneId, userDataDir);
  if (folder && fs.existsSync(folder)) {
    fs.rmSync(folder, { recursive: true, force: true });
  }
};
