import { parseMemberLookId } from '../../common/memberScenes';
import {
  FLUIDEQ_CREATOR_ID,
  type IGalleryQuery,
  type IGalleryScene,
  type TCategoryCounts,
} from '../../common/plusGallery';
import { isPremiumLookId, packIdOfLook } from '../../common/scenePacks';
import type { IGalleryAccess } from './galleryAccess';
import type { IAuthorised } from './galleryApi';
import {
  CATALOG_ON_EVENT_MS,
  CATALOG_ON_GALLERY_MS,
  type ICatalogScene,
  type ISceneCatalog,
} from './sceneCatalog';
import { countCatalogCategories, queryCatalog } from './sceneCatalogQuery';
import { markKey, type ISceneMarksStore } from './sceneMarks';

/**
 * The gallery answered from the catalog, and the installed scenes kept up to
 * date from it — the two things that used to ask the database at every list
 * and every come-back.
 */

/** A catalog row as the page receives it: without the catalog's own field. */
const asListed = ({ clip: _clip, ...scene }: ICatalogScene): IGalleryScene =>
  scene;

export interface ICatalogListDeps {
  catalog: ISceneCatalog;
  marks: ISceneMarksStore;
  access: Pick<IGalleryAccess, 'accountId'>;
  /**
   * Whether this account owns a scene outright (`my_store`'s owned list, its
   * own scenes, the admin's everything), or undefined while the store has not
   * answered — "Not mine yet" is then asked of the server.
   */
  ownedOutright: () => ((scene: IGalleryScene) => boolean) | undefined;
  now?: () => number;
}

/**
 * One page from the catalog, or undefined when it cannot be answered here —
 * no catalog yet, the account's own marks unknown — and the server's query
 * must answer instead.
 *
 * The first page of a list is the gallery being looked at: the catalog is
 * revalidated then, at most once a minute (`CATALOG_ON_GALLERY_MS`), behind
 * the answer — a change is announced and the lists ask again. With nothing
 * held yet the server answers this once, rather than the gallery waiting on
 * a second service the first time it opens; the copy that lands announces
 * itself and the lists ask again, answered here from then on.
 */
export const createCatalogLister =
  ({
    catalog,
    marks,
    access,
    ownedOutright,
    now = Date.now,
  }: ICatalogListDeps) =>
  async (
    query: IGalleryQuery,
    auth: IAuthorised,
  ): Promise<
    | { scenes: IGalleryScene[]; more: boolean; counts: TCategoryCounts }
    | undefined
  > => {
    const me = access.accountId();
    if (!me) {
      return undefined;
    }
    if ((query.offset ?? 0) === 0) {
      // Never rejects (`sceneCatalog.ts`); not awaited.
      catalog.revalidate(CATALOG_ON_GALLERY_MS).catch(() => undefined);
    }
    const scenes = catalog.scenes();
    const owned = query.notMine ? ownedOutright() : undefined;
    if (!scenes || (query.notMine && !owned)) {
      return undefined;
    }
    const held = await marks.marks(auth, me);
    if (!held || access.accountId() !== me) {
      return undefined;
    }
    const keyOf = (scene: IGalleryScene) =>
      markKey(scene.authorId, scene.sceneId);
    const listed = scenes.map(asListed);
    const asker = {
      ownsOutright: (scene: IGalleryScene) => owned?.(scene) ?? false,
      liked: (scene: IGalleryScene) => held.liked.has(keyOf(scene)),
      added: (scene: IGalleryScene) => held.added.has(keyOf(scene)),
    };
    const at = now();
    return {
      ...queryCatalog(listed, query, asker, at),
      // What each category holds under the same question, for the gallery's
      // category panel: the first page asks it, the others never use it.
      counts: countCatalogCategories(listed, query, asker, at),
    };
  };

/** The catalog's row for a look id, member or FluidEQ's own. */
export const catalogSceneOf = (
  catalog: ISceneCatalog,
  lookId: string,
): ICatalogScene | undefined => {
  if (isPremiumLookId(lookId)) {
    return catalog.find(FLUIDEQ_CREATOR_ID, packIdOfLook(lookId));
  }
  const ref = parseMemberLookId(lookId);
  return ref ? catalog.find(ref.authorId, ref.packId) : undefined;
};

export interface ICatalogUpdatesDeps {
  catalog: ISceneCatalog;
  access: Pick<IGalleryAccess, 'accountId'>;
  /** `syncGalleryScenes.ts`: takes a scene only at a higher version, once. */
  sync: (scenes: readonly IGalleryScene[]) => Promise<void>;
}

/**
 * Installed scenes brought up to date from the catalog, never in a sweep of
 * everything owned (Ivan, 2026-11-30: a scene's code "once they do they get
 * it and stays on app"). A new version is fetched once, from R2, when its
 * owner plays the scene (`updateOnPlay`); the sync itself checks ownership,
 * that the scene is here, and that the version is higher, and remembers what
 * it took for the session.
 *
 * The one exception is the maker's own scenes, which are in their looks
 * whether or not they were added (Ivan, 2026-11-25: authoring counts as
 * added): `refresh` brings those onto a computer that lacks them, as the
 * gallery refresh always did, at the come-back events, with the catalog
 * revalidated at most hourly.
 */
export const createCatalogUpdates = ({
  catalog,
  access,
  sync,
}: ICatalogUpdatesDeps) => ({
  updateOnPlay: (lookId: string): Promise<void> => {
    const scene = catalogSceneOf(catalog, lookId);
    return scene ? sync([asListed(scene)]) : Promise.resolve();
  },
  refresh: async (minAgeMs = CATALOG_ON_EVENT_MS): Promise<void> => {
    await catalog.revalidate(minAgeMs);
    const me = access.accountId();
    const own = (catalog.scenes() ?? []).filter(
      (scene) => me !== undefined && scene.authorId === me,
    );
    if (own.length > 0) {
      await sync(own.map(asListed));
    }
  },
});
