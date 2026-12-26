import { memberLookId } from '../../common/memberScenes';
import { FLUIDEQ_CREATOR_ID } from '../../common/plusGallery';
import type { IGalleryAccess } from './galleryAccess';
import {
  downloadPicture,
  isLastingPictureFile,
  publishedPictureFile,
} from './galleryApi';
import { keptPictureAddress } from './keptPictures';
import { keptScenePath } from './keptScene';
import { createPictureCache } from './pictureCache';
import { createPictureDiskCache } from './pictureDiskCache';

/**
 * A gallery picture as the page shows it (`plus-gallery-picture`): the
 * address of the file kept on disk (`keptPictures.ts`), downloaded once.
 *
 * A picture is named by its scene, version and revision — when that version
 * was published — so a kept file is never out of date. An ask without a
 * revision (the graph's scene list, the account's collection) takes the one
 * the gallery's catalog lists for that version (`listedRevision`), so a
 * picture seen before is read from disk with no question to the server. It
 * used to ask the server where the file was, once per picture per launch.
 */

/**
 * Pictures kept in memory, by the bytes they take: only those no file could
 * be kept for, having no revision to name it by or a disk that would not
 * take it. A picture is 1280 by 720 and usually 100-400KB.
 */
const PICTURE_CACHE_BYTES = 48 * 1024 * 1024;

/**
 * Pictures kept on disk, by the bytes they take: at 100-400KB each, several
 * hundred cards — more than a member browses between two releases of the
 * gallery's scenes.
 */
export const PICTURE_DISK_BYTES = 128 * 1024 * 1024;

export interface IGalleryPictures {
  picture(
    authorId: string,
    sceneId: string,
    version: number,
    revision: string,
  ): Promise<string | undefined>;
  clear(): void;
}

export const createGalleryPictures = ({
  access,
  isBlocked,
  pictureDir,
  listedRevision = () => undefined,
  logger,
}: {
  access: Pick<IGalleryAccess, 'auth' | 'owns'>;
  isBlocked: (authorId: string, sceneId: string) => boolean;
  /**
   * The gallery's shelf (`pictureShelfDir`): the addresses handed out name
   * files in it. Without one, pictures are kept for the session only.
   */
  pictureDir?: string;
  /** The revision the catalog lists for this version, if it lists it. */
  listedRevision?: (
    authorId: string,
    sceneId: string,
    version: number,
  ) => string | undefined;
  logger?: { warn(message: string): void };
}): IGalleryPictures => {
  const pictures = createPictureCache(PICTURE_CACHE_BYTES);
  const kept = pictureDir
    ? createPictureDiskCache({ dir: pictureDir, maxBytes: PICTURE_DISK_BYTES })
    : undefined;
  const inFlight = new Map<string, Promise<string | undefined>>();

  // Kept before the picture is handed over, since what is handed over is the
  // file's address: a few milliseconds after a download. A disk that will not
  // take it costs only that — the picture is still shown, as its own bytes.
  const keep = async (
    name: string,
    bytes: Uint8Array,
  ): Promise<string | undefined> => {
    try {
      await kept?.write(name, bytes);
      return kept ? keptPictureAddress('gallery', name) : undefined;
    } catch (error) {
      logger?.warn(`Could not keep a gallery picture: ${String(error)}`);
      return undefined;
    }
  };

  const load = async (
    authorId: string,
    sceneId: string,
    version: number,
    revision: string,
    key: string,
  ): Promise<string | undefined> => {
    // From disk only with a revision to name it by — without one the file
    // could be an older picture of the same version — and never for a scene
    // blocked since it was kept: the bucket would refuse it, so this does too.
    const blocked = isBlocked(authorId, sceneId);
    if (revision && !blocked && (await kept?.read(key))) {
      return keptPictureAddress('gallery', key);
    }
    const auth = await access.auth();
    // Out of the gallery, an owned scene's picture is the copy kept for its
    // owners (premium 0103); the bucket lets nobody else read it.
    const file = auth
      ? ((await publishedPictureFile(auth, authorId, sceneId)) ??
        (authorId !== FLUIDEQ_CREATOR_ID &&
        access.owns(memberLookId(authorId, sceneId))
          ? keptScenePath(authorId, sceneId, 'picture.webp')
          : undefined))
      : undefined;
    if (!auth || !file) {
      // A failure is not remembered: the next time the card is on screen
      // is the next chance.
      return undefined;
    }
    // A staged picture's name names its bytes for good
    // (`isLastingPictureFile`), so it is kept by that name too and read
    // back in every later session whether or not a revision came with the
    // ask (Ivan, 2026-11-07: "kind of slow loading").
    const lasting = isLastingPictureFile(file) ? `file:${file}` : undefined;
    if (lasting && !blocked && (await kept?.read(lasting))) {
      return keptPictureAddress('gallery', lasting);
    }
    const bytes = await downloadPicture(auth, file, `${version}-${revision}`);
    if (!bytes) {
      return undefined;
    }
    const byFile = lasting ? await keep(lasting, bytes) : undefined;
    const byRevision = revision ? await keep(key, bytes) : undefined;
    // By its revision first: that is what a later ask reads it back by.
    const address = byRevision ?? byFile;
    if (address) {
      return address;
    }
    // A data URL is the other thing the page's content policy lets an <img>
    // show, and it is only ever built from bytes that are a WebP by their own
    // header.
    const dataUrl = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
    pictures.put(key, dataUrl);
    return dataUrl;
  };

  return {
    picture: (authorId, sceneId, version, asked) => {
      const revision =
        asked || (listedRevision(authorId, sceneId, version) ?? '');
      const key = `${authorId}/${sceneId}@${version}:${revision}`;
      const cached = pictures.get(key);
      if (cached) {
        return Promise.resolve(cached);
      }
      const pending = inFlight.get(key);
      if (pending) {
        return pending;
      }
      const request = load(authorId, sceneId, version, revision, key).finally(
        () => inFlight.delete(key),
      );
      inFlight.set(key, request);
      return request;
    },
    clear: () => pictures.clear(),
  };
};
