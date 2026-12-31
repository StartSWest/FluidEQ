import { BrowserWindow, ipcMain } from 'electron';
import type { IAccountConfig } from '../../common/accountConfig';
import {
  isScenePackEnvelope,
  premiumLookId,
  type IScenePackCatalogueEntry,
} from '../../common/scenePacks';
import type { IEntitlement } from '../account/entitlement';
import type { IAccountSession } from '../account/session';
import { MAX_ENVELOPE_BYTES as MAX_PACK_ENVELOPE_BYTES } from '../plus/officialGallery';
import { fetchSceneMedia } from '../plus/sceneMediaApi';
import { bringSceneParts } from '../plus/scenePartStore';
import type { ISceneOwnership } from '../plus/sceneOwnership';
import {
  createScenePackCatalogue,
  type TOfficialListing,
} from '../scenePackCatalogue';
import { verifyScenePackEnvelope } from '../scenePackVerify';
import {
  createScenePackPublications,
  readPublications,
} from '../scenePackPublications';
import {
  createScenePackStore,
  type IScenePackListing,
  type IScenePackStore,
  type IScenePackSummary,
} from '../scenePackStore';

/**
 * Premium looks, as the renderer sees them.
 *
 * The renderer asks what is held, asks for one pack's contents when it is about
 * to draw it, and reports back when one would not run. Fetching, verifying and
 * caching stay here; so does the question of whether the account is entitled,
 * which is answered fresh on every list and every load rather than once at
 * startup — a subscription that lapses mid-session stops being offered at the
 * next switch, and one that starts mid-session is offered at the next look.
 *
 * THE SERVER IS ASKED AT EVENTS — the window coming back, the looks being
 * opened, the account changing — and nothing here counts down. For an
 * entitled account each ask is a list of versions, and only a scene whose
 * publication changed is downloaded (`scenePackPublications.ts`).
 */

export interface IScenePacksIpcDeps {
  getMainWindow: () => BrowserWindow | null;
  userDataDir: string;
  config: IAccountConfig;
  session: IAccountSession;
  entitlement: IEntitlement;
  /** Which scenes this account may play (`plus/sceneOwnership.ts`). */
  ownership: Pick<ISceneOwnership, 'owns' | 'subscribe'>;
  logger?: { info(message: string): void; warn(message: string): void };
  /**
   * The scenes added from the gallery, asked about when the looks are opened
   * (`scene-packs-refresh`), so a member's republished scene arrives the same
   * way FluidEQ's own do.
   */
  refreshGalleryScenes?: () => Promise<void>;
  /**
   * Whether the installed scenes are brought up to date at every event, in
   * one sweep. False while the gallery's catalog is held: a new version is
   * then fetched once, when its owner plays the scene (`onPlayed`), not for
   * everything owned at every come-back (Ivan, 2026-11-30). Absent, true.
   */
  sweepsUpdates?: () => boolean;
  /**
   * The gallery's listing, which already names FluidEQ's own scenes: while it
   * is held the server is asked for none of them (`scenePackCatalogue.ts`).
   */
  gallery?: TOfficialListing;
  /** A scene was handed to the renderer to draw (`scene-packs-load`). */
  onPlayed?: (id: string) => void;
  now?: () => number;
  fetchImpl?: typeof fetch;
}

export interface IScenePacksListing {
  /** The installed scenes this account may draw: the ones it owns. */
  packs: IScenePackSummary[];
  /**
   * FluidEQ's scenes this account does not own, from the server's public
   * list — none at all while Plus lasts. The picker shows them locked, and
   * choosing one opens its page to buy it.
   */
  locked: IScenePackCatalogueEntry[];
  /**
   * FluidEQ's scenes this account may play that are not on this computer:
   * bought, or the admin's, and removed from the looks or never added. Never
   * listed as looks; the lists read them only to know a publisher's own copy
   * of one, which stays out with it (`withoutOfficialCopies`). Absent where
   * a listing is made up (tests, Help's drawing), which reads as none.
   */
  away?: IScenePackCatalogueEntry[];
}

export interface IScenePacksIpcRegistration {
  store: IScenePackStore;
  subscribeScenes(listener: () => void): () => void;
  announce(): void;
  /**
   * Announce an event. An entitled account asks which scenes changed every
   * time; the catalogue for one that is not says itself when it is time.
   */
  refreshIfDue(reason: string): Promise<void>;
  /**
   * Asks the server now, whatever was asked a moment ago, and answers
   * whether `id` is then held at `version`: one of FluidEQ's own scenes its
   * maker just published, which otherwise reached their own looks only at
   * the next check (82 s after Alpine v69, measured).
   */
  refreshFor(id: string, version: number): Promise<boolean>;
  dispose(): void;
}

const CHANNELS = [
  'scene-packs-list',
  'scene-packs-load',
  'scene-packs-remove',
  'scene-packs-refresh',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Server rows → listings; anything malformed is dropped, not guessed at. */
const readListings = (body: unknown): IScenePackListing[] => {
  if (!Array.isArray(body)) {
    return [];
  }
  const listings: IScenePackListing[] = [];
  body.forEach((row) => {
    if (!isRecord(row)) {
      return;
    }
    const { id, version, envelope } = row;
    if (
      typeof id === 'string' &&
      typeof version === 'number' &&
      Number.isInteger(version) &&
      isScenePackEnvelope(envelope)
    ) {
      listings.push({ id, version, envelope });
    }
  });
  return listings;
};

export const registerScenePacksIpc = ({
  getMainWindow,
  userDataDir,
  config,
  session,
  entitlement,
  ownership,
  logger,
  refreshGalleryScenes,
  sweepsUpdates = () => true,
  gallery,
  onPlayed,
  now = Date.now,
  fetchImpl = fetch,
}: IScenePacksIpcDeps): IScenePacksIpcRegistration => {
  const store = createScenePackStore({ userDataDir, logger });
  const catalogue = createScenePackCatalogue({
    userDataDir,
    config,
    gallery,
    now,
    fetchImpl,
    logger,
  });

  const publications = createScenePackPublications({ userDataDir, logger });

  let inFlight: Promise<void> | undefined;

  const entitled = () => entitlement.status().state !== 'none';

  const owns = (id: string) => ownership.owns(premiumLookId(id));

  const listing = (): IScenePacksListing => {
    const held = store.list();
    const here = new Set(held.map((pack) => pack.id));
    const listed = catalogue.list();
    return {
      packs: held.filter((pack) => owns(pack.id)),
      locked: listed.filter((entry) => !owns(entry.id)),
      // Without these the scenes the account owns and this computer lacks
      // were in neither list, so the copy publishing keeps of each matched no
      // scene of FluidEQ's and came back into the looks it had been removed
      // from: forty "Made by you" tiles with no picture and no category
      // (Ivan, 2026-11-28: "I deleted all of them from my looks").
      away: listed.filter((entry) => owns(entry.id) && !here.has(entry.id)),
    };
  };

  const sceneListeners = new Set<() => void>();
  const announce = () => {
    getMainWindow()?.webContents.send('scene-packs-changed', listing());
    sceneListeners.forEach((listener) => listener());
  };

  /** The list as the window last had it: a listing that says the same is no news. */
  let told = JSON.stringify(catalogue.list());
  const announceIfChanged = () => {
    const next = JSON.stringify(catalogue.list());
    if (next !== told) {
      told = next;
      announce();
    }
  };
  // Whoever asked the gallery's listing again, the picker hears of a new scene.
  const unsubscribeGallery = gallery?.subscribe(announceIfChanged);

  /**
   * What an account that is not entitled fetches instead of the packs: the
   * public list of what it is missing. Anonymous on purpose — the picker is
   * on screen before anyone has signed in.
   */
  const fetchCatalogue = async () => {
    await catalogue.refresh();
    announceIfChanged();
  };

  /** One read of the packs table, parsed; undefined when it did not answer. */
  const readPacks = async (
    token: string,
    select: string,
    ids?: readonly string[],
  ): Promise<unknown> => {
    const url = new URL('/rest/v1/scene_packs', config.supabaseUrl);
    url.searchParams.set('select', select);
    if (ids) {
      // Every id has passed the pack id pattern, so none can reach outside
      // the list.
      url.searchParams.set('id', `in.(${ids.join(',')})`);
    }
    let response: Response;
    try {
      response = await fetchImpl(url.toString(), {
        headers: {
          apikey: config.supabaseAnonKey,
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
    } catch (error) {
      logger?.warn(`Scene pack listing could not reach the server: ${error}`);
      return undefined;
    }
    if (!response.ok) {
      logger?.warn(`Scene pack listing was answered ${response.status}.`);
      return undefined;
    }
    try {
      // Whole body, never streamed: see `scripted-edits.md` on `pipeline`
      // and Node's HTTP parser. A scene with artwork is about 11 MB; held, not piped.
      return JSON.parse(
        Buffer.from(await response.arrayBuffer()).toString('utf8'),
      );
    } catch {
      return undefined;
    }
  };

  /**
   * One owned pack from R2: its listing, `null` to read it from the table
   * instead, or `undefined` for nothing at all (not owned, the allowance used
   * up, bytes that are not an envelope).
   */
  const packFromMedia = async (
    token: string,
    id: string,
  ): Promise<IScenePackListing | null | undefined> => {
    const auth = { config, accessToken: token, fetchImpl };
    const outcome = await fetchSceneMedia(
      auth,
      { pack: id },
      MAX_PACK_ENVELOPE_BYTES,
    );
    if (outcome.kind === 'fallback') {
      return null;
    }
    if (outcome.kind !== 'bytes' || outcome.version === undefined) {
      return undefined;
    }
    try {
      const envelope: unknown = JSON.parse(
        Buffer.from(outcome.bytes).toString('utf8'),
      );
      if (!isScenePackEnvelope(envelope)) {
        return undefined;
      }
      // Its heavy parts first, when it names them by reference: without them
      // this version waits for the next look, and the one held goes on.
      const payload = verifyScenePackEnvelope(envelope);
      return payload === undefined || (await bringSceneParts(auth, payload))
        ? { id, version: outcome.version, envelope }
        : undefined;
    } catch {
      return undefined;
    }
  };

  /** `only`: the one scene its publisher just published (`refreshFor`). */
  const fetchListings = async (only?: string) => {
    if (!entitled()) {
      await fetchCatalogue();
      return;
    }
    // With the catalog held, nothing is swept: not even the list of versions
    // is asked, since the catalog already says them and a scene is updated
    // when it is played (`syncGalleryScenes.ts`, `updateOnPlay`).
    if (only === undefined && !sweepsUpdates()) {
      return;
    }
    let token: string;
    try {
      token = await session.accessToken();
    } catch {
      return;
    }
    // The small question first: which publication of each scene the server
    // has. Only the installed scenes whose answer changed are downloaded —
    // new scenes enter through an explicit Add.
    const server = readPublications(
      await readPacks(token, 'id,version,published_at'),
    );
    if (!entitled()) {
      return;
    }
    const changed = publications
      .changed(
        server,
        // The newest each holds, not the version a pin plays: a pinned scene
        // would read as behind and be downloaded again at every check.
        new Map(
          store.list().flatMap((pack) => {
            const version = store.newestVersion(pack.id);
            return version === undefined ? [] : [[pack.id, version] as const];
          }),
        ),
      )
      .filter((id) => only === undefined || id === only);
    if (changed.length === 0) {
      return;
    }
    // From R2 first, all asked at once (`sceneMediaApi.ts`); only what the
    // server answers `fallback` for is read from the table, which is what
    // every pack of FluidEQ 2.5 is read from.
    const fromMedia = await Promise.all(
      changed.map((id) => packFromMedia(token, id)),
    );
    const viaTable = changed.filter((_, index) => fromMedia[index] === null);
    const body =
      viaTable.length > 0
        ? await readPacks(token, 'id,version,envelope', viaTable)
        : [];
    if (body === undefined || !entitled()) {
      return;
    }
    const listings = [
      ...fromMedia.filter(
        (listing): listing is IScenePackListing =>
          listing !== null && listing !== undefined,
      ),
      ...readListings(body),
    ].filter((pack) => changed.includes(pack.id));
    const adopted = store.adopt(listings);
    // Taken whatever the store made of them: a pack that did not verify is
    // not downloaded again until the server publishes it again. A listing
    // newer than the answer it was asked from stays untaken, so the next
    // check brings the publication it belongs to.
    publications.took(
      server.filter((publication) =>
        listings.some(
          (listing) =>
            listing.id === publication.id &&
            listing.version === publication.version,
        ),
      ),
    );
    if (adopted > 0) {
      logger?.info(`Scene packs: ${adopted} brought up to date.`);
      announce();
    }
  };

  const refreshNow = () => {
    inFlight =
      inFlight ??
      fetchListings().finally(() => {
        inFlight = undefined;
      });
    return inFlight;
  };

  /**
   * An account that is entitled asks at every event: the question is a list
   * of versions, and a scene is downloaded only when its publication changed,
   * so a scene republished reaches the listener the next time the window
   * comes back or the looks are opened — while no gallery catalog is held;
   * with one, `fetchListings` asks nothing and a scene is updated when it is
   * played (`sweepsUpdates`). The catalogue an account that is not entitled
   * hears instead rations itself, launches included.
   *
   * A subscription starting: whoever just paid wants the looks now. One ending
   * changes what the picker may offer — the looks turn into locked rows — and
   * the renderer has to hear that too, with a catalogue to paint them from if
   * it has none.
   */
  const unsubscribe = entitlement.subscribe(() => {
    refreshNow().catch(() => undefined);
  });
  // A buy, an account changing, Plus: which looks play changed. Plus reaches
  // the list through here too, so the picker is told once.
  const unsubscribeOwnership = ownership.subscribe(announce);

  ipcMain.handle('scene-packs-list', () => {
    // The renderer asking is an event like any other: the picker is about to
    // be painted, which is when a list worth having is worth fetching. Not
    // awaited — the cache answers now and a change is announced when it comes.
    refreshNow().catch(() => undefined);
    return listing();
  });

  ipcMain.handle('scene-packs-load', (_event, id: unknown) => {
    if (typeof id !== 'string' || !owns(id)) {
      return undefined;
    }
    // Played now, from the copy here; a newer version, if the catalog lists
    // one, is fetched behind it and announced when it lands.
    onPlayed?.(id);
    return store.load(id);
  });

  // The looks being opened: both kinds of installed scene are asked about, and
  // the answer waits for the official ones, which the listing is made of.
  ipcMain.handle('scene-packs-refresh', async () => {
    await Promise.all([
      refreshNow(),
      refreshGalleryScenes?.().catch((error) =>
        logger?.warn(`Gallery scenes could not be checked: ${String(error)}`),
      ),
    ]);
    return listing();
  });

  ipcMain.handle('scene-packs-remove', (_event, id: unknown) => {
    if (typeof id !== 'string') {
      return false;
    }
    try {
      const removed = store.remove(id);
      if (removed) {
        announce();
      }
      return removed;
    } catch {
      return false;
    }
  });

  return {
    store,
    subscribeScenes: (listener) => {
      sceneListeners.add(listener);
      return () => {
        sceneListeners.delete(listener);
      };
    },
    announce,
    // Not logged: this is every focus of the window. A download says so when
    // one happens.
    refreshIfDue: () => refreshNow(),
    refreshFor: async (id, version) => {
      // A check already under way asked before the publication existed:
      // its answer cannot hold it, so a fresh one follows it.
      await (inFlight ?? Promise.resolve()).catch(() => undefined);
      // This one scene, whether or not the others are swept.
      await fetchListings(id);
      return store.newestVersion(id) === version;
    },
    dispose: () => {
      unsubscribe();
      unsubscribeGallery?.();
      unsubscribeOwnership();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
