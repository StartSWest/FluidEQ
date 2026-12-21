import { ipcMain } from 'electron';
import { memberLookId } from '../../common/memberScenes';
import {
  cleanGalleryQuery,
  FLUIDEQ_CREATOR_ID,
  isGallerySort,
  isPlusCategory,
  isReportReason,
  sceneDrawnHere,
  type IGalleryQuery,
  type IGalleryScene,
  type IGalleryVersion,
  type TCategoryCounts,
} from '../../common/plusGallery';
import { isSceneKind } from '../../common/sceneKind';
import { premiumLookId, type IScenePack } from '../../common/scenePacks';
import type { IMemberSceneStore } from '../memberScenes/store';
import {
  listGallery,
  listVersions,
  recordAdd,
  recordOfficialAdd,
  reportScene,
  type TGalleryFailure,
} from '../plus/galleryApi';
import {
  authorizeGallery,
  sceneRefOf,
  type IGalleryAccess,
} from '../plus/galleryAccess';
import { createGalleryPictures } from '../plus/galleryPictures';
import type { IScenePackStore } from '../scenePackStore';
import { createGallerySceneSync } from '../plus/syncGalleryScenes';
import { createGalleryRefresh } from '../plus/galleryRefresh';
import { CATALOG_ON_EVENT_MS, type ISceneCatalog } from '../plus/sceneCatalog';
import type { ISceneMarksStore } from '../plus/sceneMarks';
import {
  createCatalogLister,
  createCatalogUpdates,
} from '../plus/galleryCatalogList';
import { createOwnedSceneCache } from '../plus/ownedSceneCache';
import {
  createOwnedSceneFetch,
  type IAskedCopy,
  type IFetchedMemberScene,
} from '../plus/ownedSceneFetch';

/**
 * The Plus gallery, over IPC: listing it, its pictures, a scene's page, Add
 * and Report. The member's own publishing is in `plusPublishing.ts`.
 *
 * Browsing the list and captured pictures is for every signed-in account.
 * Downloading a scene, playing it and Add require ownership of that scene,
 * asked afresh before cached content and after each asynchronous download.
 * A scene from the gallery comes in through the same door as a file
 * somebody sent: the signature against the member key, every rule on the
 * pack, then the block list — so neither the page nor Add can take in
 * something "Open a scene file" would refuse.
 *
 * NO PATH EVER COMES FROM THE PAGE. The page names scenes by author and scene
 * id, both checked the way a look id is, and a query is rebuilt from only the
 * parts of it that check out.
 */

export type TGalleryListOutcome =
  | {
      ok: true;
      scenes: IGalleryScene[];
      more: boolean;
      /**
       * What each category holds under the same question, where the catalog
       * on this computer answered; the server's query cannot say.
       */
      counts?: TCategoryCounts;
    }
  | { ok: false; reason: TGalleryFailure };

export type TGalleryVersionsOutcome =
  | { ok: true; versions: IGalleryVersion[] }
  | { ok: false; reason: TGalleryFailure };

/** Why a scene from the gallery could not be shown or added. */
export type TGallerySceneFailure =
  | 'not-entitled'
  /** Could not be downloaded: offline, or taken down a moment ago. */
  | 'unavailable'
  | 'blocked'
  /** Downloaded, but not a scene the member key vouches for. */
  | 'changed';

export type TGalleryPreviewOutcome =
  | { ok: true; pack: IScenePack; own: boolean }
  | { ok: false; reason: TGallerySceneFailure };

export type TGalleryAddOutcome =
  | { ok: true; lookId: string }
  | { ok: false; reason: TGallerySceneFailure | 'refused' };

export interface IPlusGalleryIpcDeps {
  access: IGalleryAccess;
  store: IMemberSceneStore;
  /** Asks for the block list now; from sharing's registration. */
  refreshBlocked: () => Promise<void>;
  /** Tell the renderer the list of member scenes changed. */
  announce: () => void;
  officialStore?: IScenePackStore;
  announceOfficial?: () => void;
  /**
   * A scene the member chose to add is in their looks now: what Plus keeps
   * of it (`account/subscriptionAdds.ts`). Not awaited by the add.
   */
  onAdded?: (lookId: string) => void;
  logger?: { warn(message: string): void };
  /** The clock the list's block-list check reads; replaced in tests. */
  now?: () => number;
  /**
   * Where gallery pictures are kept between sessions (`pictureDiskCache.ts`).
   * Without one, pictures are kept for the session only.
   */
  pictureDir?: string;
  /**
   * The gallery's public listing on fluideq.com (`plus/sceneCatalog.ts`):
   * while one is held, lists are answered here and installed scenes are
   * updated when played. Without one, the server is asked as before.
   */
  catalog?: ISceneCatalog;
  /** The account's own likes and adds, laid over the catalog. */
  marks?: ISceneMarksStore;
  /** `createCatalogLister`'s `ownedOutright`. */
  ownedOutright?: () => ((scene: IGalleryScene) => boolean) | undefined;
  /** Where an owner's previewed scene files are kept (`ownedSceneCache.ts`). */
  ownedSceneDir?: string;
}

export interface IPlusGalleryRegistration {
  /**
   * A scene was handed out to be drawn: a newer version the catalog lists is
   * fetched once, behind it (`galleryCatalogList.ts`).
   */
  updateOnPlay(lookId: string): Promise<void>;
  /**
   * Asks the makers of the installed scenes for their newest, every time
   * (`plus/galleryRefresh.ts`); `force` runs once more after a check already
   * under way.
   */
  refreshIfDue(force?: boolean): Promise<void>;
  /**
   * Settles once the installed copies the lists asked about are up to date.
   * A list answers before that sync ends (`plus-gallery-list`), so this is
   * the one way to know it has.
   */
  whenSynced(): Promise<void>;
  dispose(): void;
}

const CHANNELS = [
  'plus-gallery-list',
  'plus-gallery-picture',
  'plus-gallery-preview',
  'plus-gallery-add',
  'plus-gallery-report',
  'plus-gallery-versions',
] as const;

/**
 * How old the block list may be for a gallery page to lean on it. A page only
 * filters what the server has already filtered; adding or importing a scene
 * still asks for the list every time, and the bucket refuses a blocked
 * scene's files to a preview whatever this computer's copy says.
 */
export const BLOCKED_FOR_LIST_MS = 10 * 60 * 1000;

/** Deeper than anyone scrolls; past it the query is not the gallery's. */
const MAX_OFFSET = 6000;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A query from the page, rebuilt from only the parts that check out. */
const readQuery = (value: unknown): IGalleryQuery => {
  const raw = isRecord(value) ? value : {};
  const author =
    typeof raw.authorId === 'string'
      ? sceneRefOf(raw.authorId, 'probe')?.authorId
      : undefined;
  const offset =
    typeof raw.offset === 'number' && Number.isInteger(raw.offset)
      ? Math.min(Math.max(raw.offset, 0), MAX_OFFSET)
      : 0;
  const query = cleanGalleryQuery(raw.query);
  return {
    sort: isGallerySort(raw.sort) ? raw.sort : 'liked',
    ...(raw.notMine === true ? { notMine: true } : {}),
    ...(isSceneKind(raw.kind) ? { kind: raw.kind } : {}),
    offset,
    ...(isPlusCategory(raw.category) ? { category: raw.category } : {}),
    ...(author ? { authorId: author } : {}),
    ...(query ? { query } : {}),
  };
};

const readRevision = (value: unknown) =>
  typeof value === 'string' &&
  value.length <= 40 &&
  Number.isFinite(Date.parse(value))
    ? value
    : '';

export const registerPlusGalleryIpc = ({
  access,
  store,
  refreshBlocked,
  announce,
  officialStore,
  announceOfficial,
  onAdded,
  logger,
  now = Date.now,
  pictureDir,
  catalog,
  marks,
  ownedOutright = () => undefined,
  ownedSceneDir,
}: IPlusGalleryIpcDeps): IPlusGalleryRegistration => {
  const syncInstalled = createGallerySceneSync({
    access,
    store,
    officialStore,
    announce,
    announceOfficial,
    logger,
  });
  const listFromCatalog =
    catalog && marks
      ? createCatalogLister({ catalog, marks, access, ownedOutright, now })
      : undefined;
  const catalogUpdates = catalog
    ? createCatalogUpdates({ catalog, access, sync: syncInstalled })
    : undefined;
  /** Whether the catalog stands in for the server's lists and sweeps. */
  const catalogHeld = () => catalog?.scenes() !== undefined;
  const owned = createOwnedSceneFetch({
    access,
    ...(ownedSceneDir ? { cache: createOwnedSceneCache(ownedSceneDir) } : {}),
    ...(logger ? { logger } : {}),
  });
  const galleryPictures = createGalleryPictures({
    access,
    isBlocked: (authorId, sceneId) => store.isBlocked(authorId, sceneId),
    ...(pictureDir ? { pictureDir } : {}),
    // A picture asked without a revision is named by the one the catalog
    // lists for its version, and read from disk with no question asked.
    listedRevision: (authorId, sceneId, version) => {
      const listed = catalog?.find(authorId, sceneId);
      return listed?.version === version ? listed.updatedAt : undefined;
    },
    ...(logger ? { logger } : {}),
  });
  const listsInFlight = new Map<string, Promise<TGalleryListOutcome>>();
  // Never, so the first page of a session asks.
  let lastBlockedForList = -Infinity;

  /**
   * One scene from the gallery, verified, or why not. The version is the one
   * the gallery row showed: the file a preview kept for it on disk is used
   * (`ownedSceneCache.ts`), and a newer file is simply fetched.
   */
  const fetchScene = async (
    authorId: string,
    sceneId: string,
    asked: IAskedCopy,
  ): Promise<IFetchedMemberScene | TGallerySceneFailure> =>
    owned.member(authorId, sceneId, asked);

  /**
   * The copy in the looks, when it is the version the page shows or newer:
   * an owner's live preview of a scene they have plays from it and downloads
   * nothing (Ivan, 2026-11-30: the code "stays on app").
   */
  const installedFor = (
    authorId: string,
    sceneId: string,
    version: unknown,
  ): IScenePack | undefined => {
    const pack =
      authorId === FLUIDEQ_CREATOR_ID
        ? officialStore?.load(sceneId)
        : store.load(authorId, sceneId);
    return pack && typeof version === 'number' && pack.version >= version
      ? pack
      : undefined;
  };

  const forgetEverything = () => {
    galleryPictures.clear();
  };

  /** Anybody signed in may browse; the server answers nobody else. */
  const signedIn = () => access.accountId() !== undefined;

  /**
   * One page of the gallery. The server's gallery query is the most expensive
   * thing this app asks it, so each is asked once: a page already on its way
   * for the same account is shared rather than asked again, and nothing else
   * holds the answer up.
   */
  const listPage = async (
    query: IGalleryQuery,
  ): Promise<TGalleryListOutcome> => {
    const authorization = await authorizeGallery(access, access.accountId());
    if (!authorization.ok) {
      return authorization;
    }
    // From the catalog on this computer when it can answer
    // (`galleryCatalogList.ts`); the server's query only when it cannot.
    const local = await listFromCatalog?.(query, authorization.auth);
    const listed = local
      ? ({ ok: true, ...local } as const)
      : await listGallery(authorization.auth, query);
    if (!listed.ok) {
      return listed;
    }
    // The block list, when it is older than a list page may trust. The server
    // leaves blocked scenes out of this answer already, so a page does not
    // need the newest copy — only one recent enough that the local filter
    // below agrees with it; it used to be fetched again for every page.
    if (
      access.entitled() &&
      now() - lastBlockedForList >= BLOCKED_FOR_LIST_MS
    ) {
      lastBlockedForList = now();
      await refreshBlocked();
    }
    // Without a catalog, installed copies of these scenes are brought up to
    // date behind the answer, as before. With one, a scene is updated when it
    // is played, never because a list showed it (`updateOnPlay`).
    if (!catalogHeld()) {
      syncInstalled(listed.scenes).catch((error) =>
        logger?.warn(`Could not update installed scenes: ${String(error)}`),
      );
    }
    // The server leaves blocked scenes out already; the list this computer
    // holds is asked as well, so the two can never disagree on screen.
    return {
      ok: true,
      // A FluidWallpapers scene FluidEQ would not draw whole is left out of
      // the server's answer too, which cannot tell (`sceneDrawnHere`).
      scenes: listed.scenes.filter(
        (scene) =>
          sceneDrawnHere(scene) &&
          !store.isBlocked(scene.authorId, scene.sceneId),
      ),
      more: listed.more,
      ...('counts' in listed && listed.counts ? { counts: listed.counts } : {}),
    };
  };

  ipcMain.handle(
    'plus-gallery-list',
    (_event, rawQuery: unknown): Promise<TGalleryListOutcome> => {
      const me = access.accountId();
      if (me === undefined) {
        return Promise.resolve({ ok: false, reason: 'signed-out' });
      }
      const query = readQuery(rawQuery);
      const key = `${me}:${JSON.stringify(query)}`;
      const inFlight = listsInFlight.get(key);
      if (inFlight) {
        return inFlight;
      }
      const request = listPage(query).finally(() => listsInFlight.delete(key));
      listsInFlight.set(key, request);
      return request;
    },
  );

  ipcMain.handle(
    'plus-gallery-picture',
    (
      _event,
      authorId: unknown,
      sceneId: unknown,
      version: unknown,
      rawRevision: unknown,
    ) => {
      const ref = sceneRefOf(authorId, sceneId);
      if (
        !ref ||
        !signedIn() ||
        typeof version !== 'number' ||
        !Number.isInteger(version) ||
        version < 1
      ) {
        return undefined;
      }
      return galleryPictures.picture(
        ref.authorId,
        ref.packId,
        version,
        readRevision(rawRevision),
      );
    },
  );

  ipcMain.handle(
    'plus-gallery-preview',
    async (
      _event,
      authorId: unknown,
      sceneId: unknown,
      version: unknown,
      rawRevision: unknown,
    ): Promise<TGalleryPreviewOutcome> => {
      const ref = sceneRefOf(authorId, sceneId);
      const previewAccount = access.accountId();
      // Check before fetchScene can reuse a cached envelope, and after every
      // await: a previous account's cached/downloaded bytes are not access.
      const mayPreview = () =>
        ref !== undefined &&
        previewAccount !== undefined &&
        access.accountId() === previewAccount &&
        (ref.authorId === previewAccount ||
          access.owns(
            ref.authorId === FLUIDEQ_CREATOR_ID
              ? premiumLookId(ref.packId)
              : memberLookId(ref.authorId, ref.packId),
          ));
      if (!ref || !mayPreview()) {
        return { ok: false, reason: 'not-entitled' };
      }
      const asked: IAskedCopy = {
        ...(typeof version === 'number' ? { version } : {}),
        revision: readRevision(rawRevision),
      };
      if (ref.authorId === FLUIDEQ_CREATOR_ID) {
        const here = installedFor(ref.authorId, ref.packId, asked.version);
        const fetched = here
          ? { pack: here }
          : await owned.official(ref.packId, asked);
        if (!mayPreview()) {
          return { ok: false, reason: 'not-entitled' };
        }
        if (fetched === 'plus-required') {
          return { ok: false, reason: 'not-entitled' };
        }
        const pack = fetched?.pack;
        if (!pack) {
          return { ok: false, reason: 'unavailable' };
        }
        return { ok: true, pack, own: false };
      }
      if (store.isBlocked(ref.authorId, ref.packId)) {
        return { ok: false, reason: 'blocked' };
      }
      const here = installedFor(ref.authorId, ref.packId, asked.version);
      if (here) {
        return {
          ok: true,
          pack: here,
          own: ref.authorId === access.accountId(),
        };
      }
      const fetched = await fetchScene(ref.authorId, ref.packId, asked);
      if (!mayPreview()) {
        return { ok: false, reason: 'not-entitled' };
      }
      if (typeof fetched === 'string') {
        return { ok: false, reason: fetched };
      }
      return {
        ok: true,
        pack: fetched.payload.pack,
        own: fetched.payload.author.id === access.accountId(),
      };
    },
  );

  ipcMain.handle(
    'plus-gallery-add',
    async (
      _event,
      authorId: unknown,
      sceneId: unknown,
      version: unknown,
      rawRevision: unknown,
    ): Promise<TGalleryAddOutcome> => {
      const ref = sceneRefOf(authorId, sceneId);
      const me = access.accountId();
      // Bought, or its maker's own: "quien la hace la ve, quien no la hace la
      // paga" (Ivan, 2026-10-18). Asked again after every await below.
      const mayKeep = () =>
        ref !== undefined &&
        me !== undefined &&
        access.accountId() === me &&
        (ref.authorId === me ||
          access.owns(
            ref.authorId === FLUIDEQ_CREATOR_ID
              ? premiumLookId(ref.packId)
              : memberLookId(ref.authorId, ref.packId),
          ));
      if (!ref || !me || !mayKeep()) {
        return { ok: false, reason: 'not-entitled' };
      }
      const asked: IAskedCopy = {
        ...(typeof version === 'number' ? { version } : {}),
        revision: readRevision(rawRevision),
      };
      if (ref.authorId === FLUIDEQ_CREATOR_ID) {
        // The file its page's preview kept, when it is the version shown.
        const fetched = await owned.official(ref.packId, asked);
        const auth = await access.auth();
        if (!mayKeep()) {
          return { ok: false, reason: 'not-entitled' };
        }
        if (typeof fetched !== 'object' || !officialStore) {
          return { ok: false, reason: 'unavailable' };
        }
        try {
          officialStore.adopt(
            [
              {
                id: fetched.pack.id,
                version: fetched.pack.version,
                envelope: fetched.envelope,
              },
            ],
            true,
          );
          if (!officialStore.load(ref.packId)) {
            return { ok: false, reason: 'refused' };
          }
          announceOfficial?.();
          onAdded?.(premiumLookId(ref.packId));
          // Kept for the admin's reading of what members add (premium 0047);
          // the scene is in the member's looks whether or not this lands.
          if (auth) {
            await recordOfficialAdd(auth, ref.packId);
          }
          return { ok: true, lookId: premiumLookId(ref.packId) };
        } catch (error) {
          logger?.warn(
            `Adding an official gallery scene failed: ${String(error)}`,
          );
          return { ok: false, reason: 'refused' };
        }
      }
      // A scene blocked since the list was last asked must not slip in.
      await refreshBlocked();
      if (store.isBlocked(ref.authorId, ref.packId)) {
        return { ok: false, reason: 'blocked' };
      }
      const fetched = await fetchScene(ref.authorId, ref.packId, asked);
      if (typeof fetched === 'string') {
        return { ok: false, reason: fetched };
      }
      if (!mayKeep()) {
        return { ok: false, reason: 'not-entitled' };
      }
      if (store.isBlocked(ref.authorId, ref.packId)) {
        return { ok: false, reason: 'blocked' };
      }
      try {
        // The member's own scene comes back as their own — editable, and
        // theirs to export — exactly as it does from a file.
        if (ref.authorId === me && !fetched.payload.inParts) {
          store.save(me, fetched.payload.pack);
        } else {
          store.saveImported(fetched.envelope);
        }
      } catch (error) {
        logger?.warn(`Adding a gallery scene failed: ${String(error)}`);
        return { ok: false, reason: 'refused' };
      }
      announce();
      onAdded?.(memberLookId(ref.authorId, ref.packId));
      const auth = await access.auth();
      if (auth) {
        // Counted for the maker's page; the scene is already in the member's
        // looks whether or not this lands.
        if (await recordAdd(auth, ref.authorId, ref.packId)) {
          // The catalog's lists say "added" from now on, without asking.
          marks?.note(me, 'added', ref.authorId, ref.packId, true);
        }
      }
      return { ok: true, lookId: memberLookId(ref.authorId, ref.packId) };
    },
  );

  ipcMain.handle(
    'plus-gallery-report',
    async (
      _event,
      authorId: unknown,
      sceneId: unknown,
      reason: unknown,
    ): Promise<boolean> => {
      // Whoever can see a scene can say what is wrong with it.
      const ref = sceneRefOf(authorId, sceneId);
      if (!ref || !signedIn() || !isReportReason(reason)) {
        return false;
      }
      if (ref.authorId === FLUIDEQ_CREATOR_ID) {
        return false;
      }
      const auth = await access.auth();
      return auth ? reportScene(auth, ref.authorId, ref.packId, reason) : false;
    },
  );

  // A scene's earlier versions and their notes, for its page: what anyone
  // signed in may read about a scene they can see.
  ipcMain.handle(
    'plus-gallery-versions',
    async (
      _event,
      authorId: unknown,
      sceneId: unknown,
    ): Promise<TGalleryVersionsOutcome> => {
      const ref = sceneRefOf(authorId, sceneId);
      if (!ref || !signedIn()) {
        return { ok: false, reason: 'signed-out' };
      }
      const auth = await access.auth();
      return auth
        ? listVersions(auth, ref.authorId, ref.packId)
        : { ok: false, reason: 'signed-out' };
    },
  );

  // Without a catalog: the makers of the installed scenes asked at every
  // come-back, and every newer version taken, as before.
  const sweepInstalled = createGalleryRefresh(access, syncInstalled, () => {
    const me = access.accountId();
    return [
      // The account's own page always: an own scene not on this computer
      // yet is brought into the looks by the sync (`syncGalleryScenes`).
      ...(me ? [me] : []),
      ...store
        .list()
        .filter((scene) => scene.authorId === me || access.owns(scene.lookId))
        .map((scene) => scene.authorId),
      ...((officialStore?.list() ?? []).some((pack) =>
        access.owns(premiumLookId(pack.id)),
      )
        ? [FLUIDEQ_CREATOR_ID]
        : []),
    ];
  });

  return {
    // With a catalog, the come-back revalidates it (hourly at most; at once
    // after a publication) and brings in the maker's own scenes alone.
    refreshIfDue: async (force = false) => {
      if (catalogUpdates) {
        await catalogUpdates.refresh(force ? 0 : CATALOG_ON_EVENT_MS);
        if (catalogHeld()) {
          return;
        }
      }
      await sweepInstalled(force);
    },
    updateOnPlay: (lookId) =>
      catalogHeld() && catalogUpdates
        ? catalogUpdates
            .updateOnPlay(lookId)
            .catch((error: unknown) =>
              logger?.warn(`Could not update ${lookId}: ${String(error)}`),
            )
        : Promise.resolve(),
    // Nothing added to the queue: settles after everything already in it.
    whenSynced: () => syncInstalled([]),
    dispose: () => {
      forgetEverything();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
