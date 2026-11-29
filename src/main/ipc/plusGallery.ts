import { ipcMain } from 'electron';
import type { IMemberScenePayload } from '../../common/memberSceneFile';
import { memberLookId } from '../../common/memberScenes';
import {
  cleanGalleryQuery,
  FLUIDEQ_CREATOR_ID,
  isGallerySort,
  isPlusCategory,
  isReportReason,
  type IGalleryQuery,
  type IGalleryScene,
  type IGalleryVersion,
} from '../../common/plusGallery';
import { isSceneKind } from '../../common/sceneKind';
import {
  premiumLookId,
  type IScenePack,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import { openMemberEnvelope } from '../memberScenes/sharing';
import type { IMemberSceneStore } from '../memberScenes/store';
import {
  downloadPicture,
  fetchEnvelope,
  isLastingPictureFile,
  listGallery,
  listVersions,
  publishedPictureFile,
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
import { createPictureCache } from '../plus/pictureCache';
import {
  createPictureDiskCache,
  type IPictureDiskCache,
} from '../plus/pictureDiskCache';
import { fetchOfficialScene } from '../plus/officialGallery';
import type { IScenePackStore } from '../scenePackStore';
import { createGallerySceneSync } from '../plus/syncGalleryScenes';
import { createGalleryRefresh } from '../plus/galleryRefresh';
import { keptScenePath } from '../plus/keptScene';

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
      /** The server answers each scene's type (fluideq-premium 0130). */
      typed?: true;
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
}

export interface IPlusGalleryRegistration {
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

/**
 * Scene files kept from the scene's page for its Add button, so pressing it
 * does not download the same file twice. Only the last few pages opened.
 */
const PREVIEW_CACHE_SCENES = 4;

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

interface IFetchedScene {
  envelope: IScenePackEnvelope;
  payload: IMemberScenePayload;
  revision: string;
}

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
}: IPlusGalleryIpcDeps): IPlusGalleryRegistration => {
  const syncInstalled = createGallerySceneSync({
    access,
    store,
    officialStore,
    announce,
    announceOfficial,
    logger,
  });
  const pictures = createPictureCache(PICTURE_CACHE_BYTES);
  const kept: IPictureDiskCache | undefined = pictureDir
    ? createPictureDiskCache({ dir: pictureDir, maxBytes: PICTURE_DISK_BYTES })
    : undefined;
  const picturesInFlight = new Map<string, Promise<string | undefined>>();
  const listsInFlight = new Map<string, Promise<TGalleryListOutcome>>();
  // Never, so the first page of a session asks.
  let lastBlockedForList = -Infinity;
  const previews = new Map<string, IFetchedScene>();

  const picture = async (
    authorId: string,
    sceneId: string,
    version: number,
    revision: string,
  ): Promise<string | undefined> => {
    const key = `${authorId}/${sceneId}@${version}:${revision}`;
    const cached = pictures.get(key);
    if (cached) {
      return cached;
    }
    // From disk only with a revision to name it by — without one the file
    // could be an older picture of the same version — and never for a scene
    // blocked since it was kept: the bucket would refuse it, so this does too.
    const blocked = store.isBlocked(authorId, sceneId);
    // Kept for the next session, before the picture is handed over: a few
    // milliseconds after a download, and nothing is left writing once the
    // card shows. A disk that will not take it costs only that — the picture
    // is still shown.
    const keep = (name: string, bytes: Uint8Array) =>
      kept
        ?.write(name, bytes)
        .catch((error) =>
          logger?.warn(`Could not keep a gallery picture: ${String(error)}`),
        );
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
      // ask. The graph's scene list and the account's collection ask without
      // one, and fetched every picture again at every launch (Ivan,
      // 2026-11-07: "kind of slow loading").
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
    pictures.put(key, dataUrl);
    return dataUrl;
  };

  /**
   * One scene from the gallery, verified, or why not. The version is the one
   * the gallery row showed: a page opened on it can reuse the file its
   * preview already downloaded, and a newer file is simply fetched.
   */
  const fetchScene = async (
    authorId: string,
    sceneId: string,
    version?: number,
    revision = '',
  ): Promise<IFetchedScene | TGallerySceneFailure> => {
    const lookId = memberLookId(authorId, sceneId);
    const kept = previews.get(lookId);
    if (
      kept &&
      kept.revision === revision &&
      version !== undefined &&
      kept.payload.pack.version === version
    ) {
      return kept;
    }
    const auth = await access.auth();
    const envelope = auth
      ? await fetchEnvelope(auth, authorId, sceneId, version)
      : undefined;
    if (!envelope) {
      return 'unavailable';
    }
    const payload = openMemberEnvelope(envelope);
    // The file must be the scene that was asked for: a row pointing at
    // somebody else's work is refused however well it is signed.
    if (
      !payload ||
      payload.author.id !== authorId ||
      payload.pack.id !== sceneId
    ) {
      return 'changed';
    }
    const fetched = { envelope, payload, revision };
    previews.delete(lookId);
    previews.set(lookId, fetched);
    if (previews.size > PREVIEW_CACHE_SCENES) {
      const [oldest] = previews.keys();
      previews.delete(oldest);
    }
    return fetched;
  };

  const forgetEverything = () => {
    pictures.clear();
    previews.clear();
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
    const listed = await listGallery(authorization.auth, query);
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
    // Installed copies of these scenes are brought up to date behind the
    // answer, not before it: the sync announces what it changes, and a page
    // used to wait on a newer version of a 12MB official scene downloading.
    syncInstalled(listed.scenes).catch((error) =>
      logger?.warn(`Could not update installed scenes: ${String(error)}`),
    );
    // The server leaves blocked scenes out already; the list this computer
    // holds is asked as well, so the two can never disagree on screen.
    return {
      ok: true,
      scenes: listed.scenes.filter(
        (scene) => !store.isBlocked(scene.authorId, scene.sceneId),
      ),
      more: listed.more,
      ...(listed.typed ? { typed: true } : {}),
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
      const revision = readRevision(rawRevision);
      const key = `${ref.authorId}/${ref.packId}@${version}:${revision}`;
      const inFlight = picturesInFlight.get(key);
      if (inFlight) {
        return inFlight;
      }
      const request = picture(
        ref.authorId,
        ref.packId,
        version,
        revision,
      ).finally(() => picturesInFlight.delete(key));
      picturesInFlight.set(key, request);
      return request;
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
      if (ref.authorId === FLUIDEQ_CREATOR_ID) {
        const auth = await access.auth();
        if (!mayPreview()) {
          return { ok: false, reason: 'not-entitled' };
        }
        const fetched = auth
          ? await fetchOfficialScene(auth, ref.packId)
          : undefined;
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
      const fetched = await fetchScene(
        ref.authorId,
        ref.packId,
        typeof version === 'number' ? version : undefined,
        readRevision(rawRevision),
      );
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
      if (ref.authorId === FLUIDEQ_CREATOR_ID) {
        const auth = await access.auth();
        const fetched = auth
          ? await fetchOfficialScene(auth, ref.packId)
          : undefined;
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
      const fetched = await fetchScene(
        ref.authorId,
        ref.packId,
        typeof version === 'number' ? version : undefined,
        readRevision(rawRevision),
      );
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
        if (ref.authorId === me) {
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
        await recordAdd(auth, ref.authorId, ref.packId);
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

  return {
    refreshIfDue: createGalleryRefresh(access, syncInstalled, () => {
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
    }),
    // Nothing added to the queue: settles after everything already in it.
    whenSynced: () => syncInstalled([]),
    dispose: () => {
      forgetEverything();
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel));
    },
  };
};
