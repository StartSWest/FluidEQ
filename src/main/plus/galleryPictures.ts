import { memberLookId } from '../../common/memberScenes';
import { FLUIDEQ_CREATOR_ID } from '../../common/plusGallery';
import type { IGalleryAccess } from './galleryAccess';
import {
  downloadPicture,
  isLastingPictureFile,
  publishedPictureFile,
} from './galleryApi';
import { keptScenePath } from './keptScene';
import { createPictureCache } from './pictureCache';
import { createPictureDiskCache } from './pictureDiskCache';

/**
 * A gallery picture as the page shows it (`plus-gallery-picture`): from
 * memory, from disk (`pictureDiskCache.ts`), or downloaded once and kept.
 *
 * A picture is named by its scene, version and revision — when that version
 * was published — so a kept file is never out of date. An ask without a
 * revision (the graph's scene list, the account's collection) takes the one
 * the gallery's catalog lists for that version (`listedRevision`), so a
 * picture seen before is read from disk with no question to the server. It
 * used to ask the server where the file was, once per picture per launch.
 */

/**
 * Pictures kept in memory, by the bytes they take. A picture is 1280 by 720
 * and usually 100-400KB, so this holds a gallery page or two of cards.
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
  /** Without one, pictures are kept for the session only. */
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
  // Bumped by clear(): a download that was already on its way when the cache
  // was evicted must not put its result back into the abandoned cache.
  let generation = 0;

  // Kept for the next session, before the picture is handed over: a few
  // milliseconds after a download, and nothing is left writing once the card
  // shows. A disk that will not take it costs only that — the picture is
  // still shown.
  const keep = (name: string, bytes: Uint8Array) =>
    kept
      ?.write(name, bytes)
      .catch((error: unknown) =>
        logger?.warn(`Could not keep a gallery picture: ${String(error)}`),
      );

  const load = async (
    authorId: string,
    sceneId: string,
    version: number,
    revision: string,
    key: string,
  ): Promise<string | undefined> => {
    const startedAt = generation;
    // From disk only with a revision to name it by — without one the file
    // could be an older picture of the same version — and never for a scene
    // blocked since it was kept: the bucket would refuse it, so this does too.
    const blocked = isBlocked(authorId, sceneId);
    let bytes = revision && !blocked ? await kept?.read(key) : undefined;
    if (!bytes) {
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
      bytes = lasting && !blocked ? await kept?.read(lasting) : undefined;
      if (!bytes) {
        bytes = await downloadPicture(auth, file, `${version}-${revision}`);
        if (!bytes) {
          return undefined;
        }
        if (lasting) {
          await keep(lasting, bytes);
        }
        if (revision) {
          await keep(key, bytes);
        }
      }
    }
    // A data URL is what the page's content policy lets an <img> show, and it
    // is only ever built from bytes that are a WebP by their own header.
    const dataUrl = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
    if (startedAt === generation) {
      pictures.put(key, dataUrl);
    }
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
      const request = load(authorId, sceneId, version, revision, key);
      const tracked: Promise<string | undefined> = request.finally(() => {
        if (inFlight.get(key) === tracked) {
          inFlight.delete(key);
        }
      });
      inFlight.set(key, tracked);
      return tracked;
    },
    clear: () => {
      generation += 1;
      pictures.clear();
      inFlight.clear();
    },
  };
};
