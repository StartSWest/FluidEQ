import { MAX_MEMBER_SCENE_FILE_BYTES } from '../../common/memberSceneFile';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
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
 * Bounded by bytes, the scenes looked at longest ago going first
 * (`boundedDiskCache.ts`): packs average 2 MB and reach 10, so this keeps
 * dozens of previews — far more than anybody owns without adding.
 */

export const OWNED_SCENE_CACHE_BYTES = 256 * 1024 * 1024;

/**
 * Files are named by the copy they hold: the look id with its version and
 * the publication's revision (`ownedSceneFetch.ts`), so a name never holds
 * two contents.
 */
export interface IOwnedSceneCache {
  read(copy: string): Promise<IScenePackEnvelope | undefined>;
  write(copy: string, envelope: IScenePackEnvelope): Promise<void>;
}

const envelopeOf = (bytes: Uint8Array): IScenePackEnvelope | undefined => {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(bytes).toString('utf8'));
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
    extension: '.scene',
    accepts: (bytes) =>
      bytes.length <= MAX_MEMBER_SCENE_FILE_BYTES && !!envelopeOf(bytes),
  });
  return {
    read: async (copy) => {
      const bytes = await disk.read(copy);
      return bytes ? envelopeOf(bytes) : undefined;
    },
    write: (copy, envelope) =>
      disk.write(
        copy,
        new Uint8Array(Buffer.from(JSON.stringify(envelope), 'utf8')),
      ),
  };
};
