import fs from 'fs';
import path from 'path';
import type { IAccountConfig } from '../common/accountConfig';
import {
  normalizeCatalogueEntry,
  type IScenePackCatalogueEntry,
} from '../common/scenePacks';
import { CATALOG_ON_EVENT_MS, type ISceneCatalog } from './plus/sceneCatalog';

/**
 * The Plus looks that exist, for an account that cannot draw them.
 *
 * The picker shows every Plus look as a locked row before anyone subscribes —
 * the name, the icon, the tag — so the free app says what Plus is instead of
 * hiding it, and choosing a locked row opens the upgrade card. This is the
 * list those rows are painted from: names and colours, never a shader.
 *
 * THE GALLERY'S LISTING SAYS IT ALREADY (`plus/sceneCatalog.ts`). FluidEQ's
 * own rows in it are the same scenes with the same names and colours, read
 * from the same table, and that file comes from fluideq.com, is kept here and
 * is answered with a 304 while nothing changed. The server was asked for the
 * same names again, whole and with no way to hear "nothing new", at every
 * launch and every opening of the picker.
 *
 * The server's public catalogue is asked only while no gallery listing is
 * held: a first launch the site did not answer. It is asked with the app's
 * publishable key alone, because the picker exists before there is an account
 * to speak for, at most once in `CATALOGUE_STALE_AFTER_MS`, launches
 * included: its answer is kept on disk with when it came. A plain file, not
 * `safeStorage`: there is nothing in it that is not on the product page.
 *
 * Nothing here counts down. The IPC layer asks for a refresh at the same
 * events the packs and the subscription use, and this module only says
 * whether the answer changed.
 */

const FILE = path.join('scene-packs', 'catalogue.json');

/** How old the server's answer may be before an event asks for it again. */
export const CATALOGUE_STALE_AFTER_MS = 4 * 60 * 60 * 1000;

export type TOfficialListing = Pick<
  ISceneCatalog,
  'scenes' | 'revalidate' | 'subscribe'
>;

export interface IScenePackCatalogue {
  /** The scenes that exist, as last heard, verified for shape. */
  list(): IScenePackCatalogueEntry[];
  /** Hear again what exists, if it is time. Resolves to whether the list changed. */
  refresh(): Promise<boolean>;
}

export interface IScenePackCatalogueOptions {
  userDataDir: string;
  config: IAccountConfig;
  /** The gallery's listing, which names FluidEQ's own scenes too. */
  gallery?: TOfficialListing;
  now?: () => number;
  fetchImpl?: typeof fetch;
  logger?: { info(message: string): void; warn(message: string): void };
}

const readEntries = (body: unknown): IScenePackCatalogueEntry[] => {
  if (!Array.isArray(body)) {
    return [];
  }
  const seen = new Set<string>();
  const entries: IScenePackCatalogueEntry[] = [];
  body.forEach((row) => {
    const entry = normalizeCatalogueEntry(row);
    if (entry && !seen.has(entry.id)) {
      seen.add(entry.id);
      entries.push(entry);
    }
  });
  return entries;
};

/**
 * The cache holds server rows, not app entries, so the file is read through
 * the same checks the network answer is — one parser, one shape, and a stale
 * file from an older build is filtered exactly as a stale server would be.
 */
const toRow = (entry: IScenePackCatalogueEntry) => ({
  id: entry.id,
  version: entry.version,
  names: entry.names,
  fallback_style: entry.fallbackStyle,
  swatch: entry.swatch,
});

const sameList = (
  a: readonly IScenePackCatalogueEntry[],
  b: readonly IScenePackCatalogueEntry[],
) => JSON.stringify(a) === JSON.stringify(b);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The gallery's rows of FluidEQ's own, as the server's catalogue lists them: by id. */
const officialOf = (
  scenes: ReturnType<ISceneCatalog['scenes']>,
): IScenePackCatalogueEntry[] =>
  readEntries(
    (scenes ?? [])
      .filter(({ official }) => official)
      .map(({ sceneId, version, names, swatch }) => ({
        id: sceneId,
        version,
        names,
        swatch,
      })),
  ).sort((a, b) => (a.id < b.id ? -1 : 1));

/** Atomic write, as every other cache under userData does it. */
const writeAtomically = (filePath: string, contents: string) => {
  const temporaryPath = `${filePath}.tmp`;
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  try {
    fs.writeFileSync(temporaryPath, contents, 'utf8');
    fs.renameSync(temporaryPath, filePath);
  } catch (error) {
    try {
      fs.rmSync(temporaryPath, { force: true });
    } catch {
      // Preserve the original error if cleanup also fails.
    }
    throw error;
  }
};

export const createScenePackCatalogue = ({
  userDataDir,
  config,
  gallery,
  now = Date.now,
  fetchImpl = fetch,
  logger,
}: IScenePackCatalogueOptions): IScenePackCatalogue => {
  const filePath = path.join(userDataDir, FILE);

  const readCached = (): {
    entries: IScenePackCatalogueEntry[];
    askedAt: number;
  } => {
    const none = { entries: [], askedAt: -Infinity };
    try {
      const kept: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return isRecord(kept) && typeof kept.askedAt === 'number'
        ? { entries: readEntries(kept.rows), askedAt: kept.askedAt }
        : none;
    } catch {
      return none;
    }
  };

  let { entries, askedAt } = readCached();

  // Read again only when the gallery's listing is another one.
  let readFrom: ReturnType<ISceneCatalog['scenes']>;
  let official: IScenePackCatalogueEntry[] = [];
  const fromGallery = () => {
    const scenes = gallery?.scenes();
    if (scenes !== readFrom) {
      readFrom = scenes;
      official = officialOf(scenes);
    }
    return official;
  };
  /** The gallery's word first; the server's while there is none. */
  const list = () => {
    const named = fromGallery();
    return named.length > 0 ? named : entries;
  };

  /** Behind the last answer, the clock was ahead then and is right now. */
  const isStale = () =>
    now() < askedAt || now() - askedAt >= CATALOGUE_STALE_AFTER_MS;

  return {
    list,

    refresh: async () => {
      if (gallery) {
        const before = list();
        // Never rejects, and asks the site at most hourly (`sceneCatalog.ts`).
        await gallery.revalidate(CATALOG_ON_EVENT_MS);
        if (fromGallery().length > 0) {
          return !sameList(before, list());
        }
      }
      if (!isStale()) {
        return false;
      }
      // One that fails waits its turn too, but is not remembered on disk.
      askedAt = now();
      let response: Response;
      try {
        // A remote procedure rather than a table: the packs table is readable
        // only by a paying account, and this is the one door through it that
        // gives away nothing worth paying for.
        const url = new URL('/rest/v1/rpc/scene_catalogue', config.supabaseUrl);
        url.searchParams.set('p_parts', 'true');
        response = await fetchImpl(url.toString(), {
          headers: {
            apikey: config.supabaseAnonKey,
            Authorization: `Bearer ${config.supabaseAnonKey}`,
            Accept: 'application/json',
          },
        });
      } catch (error) {
        logger?.warn(`Scene catalogue could not reach the server: ${error}`);
        return false;
      }
      if (!response.ok) {
        logger?.warn(`Scene catalogue was answered ${response.status}.`);
        return false;
      }
      let body: unknown;
      try {
        // Whole body, never streamed: see `scripted-edits.md` on `pipeline`
        // and Node's HTTP parser. A catalogue is a few kilobytes.
        body = JSON.parse(
          Buffer.from(await response.arrayBuffer()).toString('utf8'),
        );
      } catch {
        return false;
      }
      const next = readEntries(body);
      const isNews = !sameList(entries, next);
      entries = next;
      // Written when nothing changed too: when it was asked is part of it.
      try {
        writeAtomically(
          filePath,
          JSON.stringify({ askedAt, rows: next.map(toRow) }),
        );
      } catch (error) {
        logger?.warn(`Scene catalogue could not be cached: ${error}`);
      }
      if (isNews) {
        logger?.info(`Scene catalogue: ${next.length} looks listed.`);
      }
      return isNews;
    },
  };
};
