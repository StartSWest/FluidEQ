import {
  isPublicSceneMediaUrl,
  type IPublicScene,
} from '../../common/publicScenes';
import { MAX_PREVIEW_BYTES } from '../../common/scenePreviewMedia';
import type { IDiskCache } from './boundedDiskCache';
import { isCardPicture, MAX_PICTURE_BYTES } from './galleryApi';
import { asGalleryClip, type IGalleryClip } from './galleryClip';
import {
  CATALOG_ON_GALLERY_MS,
  type ICatalogScene,
  type ISceneCatalog,
} from './sceneCatalog';

/**
 * The gallery's public posters and clips, for the Scenes page of somebody not
 * signed in (`common/publicScenes`). Everything comes from the catalog this
 * computer already keeps (`sceneCatalog.ts`), and a picture or a clip only
 * from the URL the catalog names for that scene — never from a URL the window
 * hands over, so the window cannot make main fetch anything else.
 *
 * Posters are named by their bytes (the site puts a hash in every name), so
 * one on disk is never out of date and is read back with no request. Clips
 * are kept in memory for the session, a handful at most: the page plays one
 * at a time, and the site's cache answers the rest.
 */

/** Clips kept in memory: about 0.6 MB each, one per tile of the page. */
const CLIPS_KEPT = 8;

export interface IPublicScenes {
  /** Up to `limit` scenes that have a poster, most liked first. */
  list(limit: number): Promise<IPublicScene[]>;
  /** A scene's poster as a data URL, or undefined. */
  poster(authorId: string, sceneId: string): Promise<string | undefined>;
  /** A scene's clip, or undefined. */
  clip(authorId: string, sceneId: string): Promise<IGalleryClip | undefined>;
}

const fetchBounded = async (
  fetchImpl: typeof fetch,
  url: string,
  maxBytes: number,
): Promise<Uint8Array | undefined> => {
  try {
    const response = await fetchImpl(url);
    if (
      !response.ok ||
      Number(response.headers.get('content-length') ?? 0) > maxBytes
    ) {
      await response.body?.cancel();
      return undefined;
    }
    // Whole, never streamed: see CLAUDE.md on `pipeline`.
    const bytes = new Uint8Array(await response.arrayBuffer());
    return bytes.byteLength > 0 && bytes.byteLength <= maxBytes
      ? bytes
      : undefined;
  } catch {
    // Offline: the tile keeps its still, and the next visit asks again.
    return undefined;
  }
};

export const createPublicScenes = ({
  catalog,
  posters,
  fetchImpl = fetch,
  logger,
}: {
  catalog: Pick<ISceneCatalog, 'scenes' | 'find' | 'revalidate'>;
  /** Where posters are kept between sessions; without one, none are. */
  posters?: IDiskCache;
  fetchImpl?: typeof fetch;
  logger?: { warn(message: string): void };
}): IPublicScenes => {
  const clips = new Map<string, IGalleryClip>();
  const inFlight = new Map<string, Promise<unknown>>();

  const once = <T>(key: string, ask: () => Promise<T>): Promise<T> => {
    const pending = inFlight.get(key);
    if (pending) {
      return pending as Promise<T>;
    }
    const request = ask().finally(() => inFlight.delete(key));
    inFlight.set(key, request);
    return request;
  };

  const sceneOf = (authorId: string, sceneId: string) =>
    catalog.find(authorId, sceneId);

  const toPublic = (scene: ICatalogScene): IPublicScene => ({
    authorId: scene.authorId,
    sceneId: scene.sceneId,
    version: scene.version,
    names: scene.names,
    hasClip: scene.clipUrl !== undefined,
  });

  return {
    list: async (limit) => {
      // The page being opened is an event like the gallery being opened:
      // asked at most once a minute, and a 304 when nothing changed.
      await catalog.revalidate(CATALOG_ON_GALLERY_MS).catch(() => false);
      const withPoster = (catalog.scenes() ?? []).filter(
        (scene) => scene.posterUrl !== undefined,
      );
      // FluidEQ's own kind first: this is FluidEQ's page. Live wallpapers
      // made in FluidWallpapers fill in only when there are not enough.
      const ordered = [
        ...withPoster.filter((scene) => !scene.wallpaper),
        ...withPoster.filter((scene) => scene.wallpaper),
      ];
      return ordered.slice(0, Math.max(0, Math.min(limit, 24))).map(toPublic);
    },

    poster: (authorId, sceneId) => {
      const url = sceneOf(authorId, sceneId)?.posterUrl;
      if (!isPublicSceneMediaUrl(url)) {
        return Promise.resolve(undefined);
      }
      return once(`poster:${url}`, async () => {
        let bytes = await posters?.read(url);
        if (!bytes) {
          bytes = await fetchBounded(fetchImpl, url, MAX_PICTURE_BYTES);
          if (!bytes || !isCardPicture(bytes)) {
            return undefined;
          }
          await posters
            ?.write(url, bytes)
            .catch((error: unknown) =>
              logger?.warn(`Could not keep a public poster: ${String(error)}`),
            );
        }
        // A data URL is what the page's content policy lets an <img> show,
        // and it is only built from bytes that are a WebP by their header.
        return `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
      });
    },

    clip: (authorId, sceneId) => {
      const url = sceneOf(authorId, sceneId)?.clipUrl;
      if (!isPublicSceneMediaUrl(url)) {
        return Promise.resolve(undefined);
      }
      const kept = clips.get(url);
      if (kept) {
        return Promise.resolve(kept);
      }
      return once(`clip:${url}`, async () => {
        const bytes = await fetchBounded(fetchImpl, url, MAX_PREVIEW_BYTES);
        // Bytes are a clip only when the bounded reader says so.
        const clip = bytes ? asGalleryClip(bytes) : undefined;
        if (clip) {
          clips.set(url, clip);
          while (clips.size > CLIPS_KEPT) {
            const [oldest] = clips.keys();
            clips.delete(oldest);
          }
        }
        return clip;
      });
    },
  };
};
