import fs from 'fs';
import path from 'path';
import { safeStorage } from 'electron';
import { MAX_MEMBER_SCENE_FILE_BYTES } from '../../common/memberSceneFile';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import { secureEncryptionAvailable } from '../encryptedJsonStore';
import { createBoundedDiskCache } from './boundedDiskCache';

/**
 * The scene files an owner's live previews downloaded, kept on disk by scene
 * and version (Ivan, 2026-11-30: "once they do they get it and stays on
 * app"). A scene's page plays the scene itself to whoever owns it; for a
 * scene that is not in their looks — bought and never added, or removed —
 * that file used to be downloaded again at every visit of every session, a
 * whole pack each time. Now a version is downloaded once; a new version has
 * a new key and is simply fetched.
 *
 * Only ever written after the owner check that lets the download happen, and
 * read only behind the same check, asked again (`ipc/plusGallery.ts`). What
 * comes back is an envelope by shape alone; the caller verifies its signature
 * and that it is the scene asked for, exactly as a download is verified, so a
 * file changed on disk is refused like a file changed on the wire.
 *
 * Encrypted with the system's key, like every other file of a scene somebody
 * pays for (`scenePartStore.ts`); where the system has none, nothing is kept
 * and a preview is downloaded each time. Up to 3.1 these files were not, so
 * the ones an older version left are taken away as the app starts. All of them
 * go with the downloads Plus brought, when it ends (`subscriptionLapse.ts`):
 * what the account still owns is downloaded again the next time it is looked
 * at.
 *
 * Bounded by bytes, the scenes looked at longest ago going first
 * (`boundedDiskCache.ts`): packs average 2 MB and reach 10, so this keeps
 * dozens of previews — far more than anybody owns without adding.
 */

export const OWNED_SCENE_CACHE_BYTES = 256 * 1024 * 1024;

/** The cipher adds a few dozen bytes to the largest scene there is. */
const MAX_KEPT_BYTES = MAX_MEMBER_SCENE_FILE_BYTES + 1024;

/**
 * Files are named by the copy they hold: the look id with its version and
 * the publication's revision (`ownedSceneFetch.ts`), so a name never holds
 * two contents.
 */
export interface IOwnedSceneCache {
  read(copy: string): Promise<IScenePackEnvelope | undefined>;
  write(copy: string, envelope: IScenePackEnvelope): Promise<void>;
}

/** Where they are kept, in the app's own folder. */
export const ownedSceneDir = (userDataDir: string): string =>
  path.join(userDataDir, 'gallery-owned-scenes');

const EXTENSION = '.kept';
/** What 3.1 and earlier wrote, as it came. */
const PLAIN_EXTENSION = '.scene';

/** Takes away the files of `dir` that end with one of these. */
const takeAway = async (dir: string, endings: readonly string[]) => {
  const names = await fs.promises.readdir(dir).catch(() => []);
  await Promise.all(
    names
      .filter((name) => endings.some((ending) => name.endsWith(ending)))
      .map((name) => fs.promises.rm(path.join(dir, name), { force: true })),
  );
};

/** Every preview kept in `dir`, gone: Plus has ended. */
export const dropOwnedScenes = (dir: string): Promise<void> =>
  takeAway(dir, [EXTENSION, PLAIN_EXTENSION, '.tmp']);

const envelopeOf = (bytes: Uint8Array): IScenePackEnvelope | undefined => {
  if (!secureEncryptionAvailable()) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(
      safeStorage.decryptString(Buffer.from(bytes)),
    );
    return isScenePackEnvelope(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

export const createOwnedSceneCache = (
  dir: string,
  maxBytes = OWNED_SCENE_CACHE_BYTES,
): IOwnedSceneCache => {
  const disk = createBoundedDiskCache({
    dir,
    maxBytes,
    extension: EXTENSION,
    accepts: (bytes) =>
      bytes.length <= MAX_KEPT_BYTES && envelopeOf(bytes) !== undefined,
  });
  // At the start, not at the first preview: somebody who never opens the
  // gallery again has them all the same. One still in use is left for the
  // next start.
  const plainGone = takeAway(dir, [PLAIN_EXTENSION]).catch(() => undefined);
  return {
    read: async (copy) => {
      await plainGone;
      if (!secureEncryptionAvailable()) {
        // Not read at all: a file the system's key cannot open for now would
        // be taken for a torn one, and deleted.
        return undefined;
      }
      const bytes = await disk.read(copy);
      return bytes ? envelopeOf(bytes) : undefined;
    },
    write: async (copy, envelope) => {
      await plainGone;
      if (!secureEncryptionAvailable()) {
        return;
      }
      await disk.write(
        copy,
        new Uint8Array(safeStorage.encryptString(JSON.stringify(envelope))),
      );
    },
  };
};
