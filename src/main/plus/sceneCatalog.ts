import fs from 'fs';
import path from 'path';
import { OFFICIAL_SITE_URL } from '../../common/branding';
import { parseGalleryRow, type IGalleryScene } from '../../common/plusGallery';
import { isPublicSceneMediaUrl } from '../../common/publicScenes';
import { SCENE_PARTS_VERSION } from '../../common/sceneParts';
import { replaceFileNow } from '../asyncWriter';

/**
 * The gallery's public listing, downloaded once from fluideq.com, kept on disk
 * and revalidated with its ETag — the list every gallery page, the look
 * picker's new marks and a clip's version are read from, with no question to
 * the database (Ivan, 2026-11-30: "load the viz lib once and cache the
 * necessary info in the apps and only get new things every hour").
 *
 * The site's Worker serves it (FluidEQ-Site `api/lib/scene-catalog.mjs`),
 * built by the server (fluideq-premium 0136) whenever a scene is published,
 * updated, unpublished or taken down, and once an hour for the counts. A
 * revalidation that finds nothing new is a 304 of a few hundred bytes.
 *
 * NOTHING HERE COUNTS DOWN. `revalidate(minAge)` is asked at events — the
 * gallery being opened, the window coming back — and asks the site only when
 * the last answer is older than `minAge`, measured from timestamps.
 *
 * While the server tells this FluidEQ what changes (`serverListings.ts`), the
 * listing is asked for when it says so and at no other event.
 *
 * What it cannot get, it does without: no file yet, a site that answers 503
 * (not built yet) or 404 (not deployed), no network — the copy on disk stays
 * in use, and with no copy at all the gallery asks the server as it always
 * did (`galleryCatalogList.ts`).
 */

/**
 * With the scenes whose heavy parts are in files of their own, which this app
 * opens (`common/sceneParts.ts`). A site without that second list answers the
 * same address with the first.
 */
export const SCENE_CATALOG_URL = `${OFFICIAL_SITE_URL}/api/scenes/catalog?parts=${SCENE_PARTS_VERSION}`;

/** Opening the gallery: at most once a minute, like its own lists. */
export const CATALOG_ON_GALLERY_MS = 60_000;

/** Any other event: at most hourly (Ivan: "only get new things every hour"). */
export const CATALOG_ON_EVENT_MS = 60 * 60_000;

/**
 * Largest document accepted. A row is about 600 bytes; this is room for some
 * fifteen thousand scenes, against 47 on 2026-11-24.
 */
export const MAX_CATALOG_BYTES = 8 * 1024 * 1024;

const FILE = 'scene-catalog.json';

export interface ICatalogScene extends IGalleryScene {
  /**
   * The upload id of the ten-second clip published with this version, which
   * its file name carries; absent when it has none.
   */
  clip?: string;
  /**
   * The version's picture and clip as public copies (`common/publicScenes`),
   * for somebody not signed in; absent until the site has copied them, and
   * for any URL off the public prefix.
   */
  posterUrl?: string;
  clipUrl?: string;
}

const UPLOAD_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export interface ISceneCatalog {
  /** Every listed scene, or undefined while no catalog is held. */
  scenes(): readonly ICatalogScene[] | undefined;
  /** One scene by its maker and id, or undefined. */
  find(authorId: string, sceneId: string): ICatalogScene | undefined;
  /**
   * Asks the site when the last answer is older than `minAgeMs`; resolves to
   * whether the listing changed. Never rejects.
   */
  revalidate(minAgeMs: number): Promise<boolean>;
  /**
   * Asks the site now: the server said that the listing is another. After any
   * question under way, which may have been answered before it was. Resolves
   * to whether the site answered; never rejects.
   */
  renew(): Promise<boolean>;
  /** Hear of every change of the listing. */
  subscribe(listener: () => void): () => void;
}

interface IHeld {
  etag: string;
  scenes: ICatalogScene[];
  byScene: Map<string, ICatalogScene>;
}

const keyOf = (authorId: string, sceneId: string) => `${authorId}/${sceneId}`;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * The served document, read row by row through the gallery's own parser —
 * the same one every `gallery_scenes` row goes through, so nothing the site
 * sends is shown that the server's answer could not have shown. A row that
 * does not parse is dropped; a document that is not one is refused whole.
 */
export const readCatalog = (body: unknown): ICatalogScene[] | undefined => {
  if (
    !isRecord(body) ||
    body.format !== 1 ||
    !Number.isSafeInteger(body.version) ||
    !Array.isArray(body.scenes)
  ) {
    return undefined;
  }
  const seen = new Set<string>();
  return body.scenes.flatMap((row: unknown) => {
    const scene = parseGalleryRow(row);
    if (!scene || !isRecord(row)) {
      return [];
    }
    const key = keyOf(scene.authorId, scene.sceneId);
    if (seen.has(key)) {
      return [];
    }
    seen.add(key);
    // Nobody's own marks ride the file; they are laid over it per account
    // (`sceneMarks.ts`).
    const clip =
      typeof row.clip === 'string' && UPLOAD_ID.test(row.clip)
        ? { clip: row.clip }
        : {};
    const poster = isPublicSceneMediaUrl(row.poster_url)
      ? { posterUrl: row.poster_url }
      : {};
    const clipUrl = isPublicSceneMediaUrl(row.clip_url)
      ? { clipUrl: row.clip_url }
      : {};
    return [
      { ...scene, liked: false, added: false, ...clip, ...poster, ...clipUrl },
    ];
  });
};

const hold = (etag: string, scenes: ICatalogScene[]): IHeld => ({
  etag,
  scenes,
  byScene: new Map(
    scenes.map((scene) => [keyOf(scene.authorId, scene.sceneId), scene]),
  ),
});

/** The copy kept on disk: the served bytes as they came, with their ETag. */
const readKept = (filePath: string): IHeld | undefined => {
  try {
    const kept: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (
      !isRecord(kept) ||
      typeof kept.etag !== 'string' ||
      typeof kept.body !== 'string'
    ) {
      return undefined;
    }
    const scenes = readCatalog(JSON.parse(kept.body));
    return scenes ? hold(kept.etag, scenes) : undefined;
  } catch {
    // None yet, or torn by a crash before atomic writes: fetched afresh.
    return undefined;
  }
};

export const createSceneCatalog = ({
  dir,
  url = SCENE_CATALOG_URL,
  fetchImpl = fetch,
  now = Date.now,
  isTold = () => false,
  logger,
}: {
  dir: string;
  url?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
  /** Whether the copy here is the one the server's last word spoke of. */
  isTold?: () => boolean;
  logger?: { info(message: string): void; warn(message: string): void };
}): ISceneCatalog => {
  const filePath = path.join(dir, FILE);
  let held = readKept(filePath);
  // Never in this session: the first event asks, and with a copy on disk the
  // answer is a 304.
  let checkedAt = -Infinity;
  let inFlight: Promise<boolean> | undefined;
  /** Whether the last question was answered with a listing, new or the same. */
  let isAnswered = false;
  const listeners = new Set<() => void>();

  const ask = async (): Promise<boolean> => {
    isAnswered = false;
    let response: Response;
    try {
      response = await fetchImpl(url, {
        headers: {
          Accept: 'application/json',
          ...(held ? { 'If-None-Match': `"${held.etag}"` } : {}),
        },
      });
    } catch {
      // Offline: asked again at the next event that is due.
      return false;
    }
    checkedAt = now();
    if (response.status === 304 || !response.ok) {
      isAnswered = response.status === 304;
      if (!isAnswered) {
        logger?.warn(`Scene catalog answered ${response.status}.`);
      }
      return false;
    }
    const etag = (response.headers.get('etag') ?? '')
      .replace(/^W\//, '')
      .replace(/"/g, '');
    if (
      !/^[0-9a-f]{64}$/.test(etag) ||
      Number(response.headers.get('content-length') ?? 0) > MAX_CATALOG_BYTES
    ) {
      return false;
    }
    let text: string;
    let scenes: ICatalogScene[] | undefined;
    try {
      // Whole, never streamed: see `scripted-edits.md` on `pipeline`.
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength > MAX_CATALOG_BYTES) {
        return false;
      }
      text = Buffer.from(bytes).toString('utf8');
      scenes = readCatalog(JSON.parse(text));
    } catch {
      return false;
    }
    isAnswered = scenes !== undefined;
    if (!scenes || etag === held?.etag) {
      return false;
    }
    held = hold(etag, scenes);
    // Kept for the next launch. A disk that refuses costs only that: the
    // listing is in use now and is fetched whole at the next launch.
    try {
      // The first time there is no folder: nothing else of FluidEQ's makes
      // it, and the write beside the file needs it there.
      await fs.promises.mkdir(dir, { recursive: true });
      await replaceFileNow(filePath, JSON.stringify({ etag, body: text }));
    } catch (error) {
      logger?.warn(`Scene catalog could not be kept: ${String(error)}`);
    }
    logger?.info(`Scene catalog: ${scenes.length} scenes.`);
    listeners.forEach((listener) => listener());
    return true;
  };

  const start = () => {
    inFlight = ask().finally(() => {
      inFlight = undefined;
    });
    return inFlight;
  };

  return {
    scenes: () => held?.scenes,
    find: (authorId, sceneId) => held?.byScene.get(keyOf(authorId, sceneId)),
    revalidate: (minAgeMs) => {
      if (inFlight) {
        return inFlight;
      }
      if (now() - checkedAt < minAgeMs || (held && isTold())) {
        return Promise.resolve(false);
      }
      return start();
    },
    renew: async () => {
      if (inFlight) {
        await inFlight;
      }
      // Another event may have begun one since: that one is as new as this.
      await (inFlight ?? start());
      return isAnswered;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
