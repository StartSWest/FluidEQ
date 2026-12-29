import path from 'path';
import type { BrowserWindow } from 'electron';
import type { IGalleryScene } from '../../common/plusGallery';
import type { ISceneStore } from '../../common/sceneStore';
import { createSceneCatalog, type ISceneCatalog } from './sceneCatalog';
import { createSceneMarks, type ISceneMarksStore } from './sceneMarks';

/**
 * The gallery's catalog and the account's marks, made once for the app
 * (`memberServices.ts`): the catalog kept under userData, the window told
 * whenever the listing changes so its lists ask again — now answered from
 * the new copy on this computer.
 */

export interface IGalleryCatalogServices {
  catalog: ISceneCatalog;
  marks: ISceneMarksStore;
  /** `createCatalogLister`'s `ownedOutright`. */
  ownedOutright: () => ((scene: IGalleryScene) => boolean) | undefined;
  /** A scene was handed out to be drawn; bound once the gallery exists. */
  played(lookId: string): void;
  bindPlayed(update: (lookId: string) => void): void;
  dispose(): void;
}

export const createGalleryCatalogServices = ({
  userDataDir,
  getMainWindow,
  accountId,
  knownStore,
  isTold,
  logger,
}: {
  userDataDir: string;
  getMainWindow: () => BrowserWindow | null;
  accountId: () => string | undefined;
  /** What `my_store` last answered (`sceneOwnership.known`). */
  knownStore: () => ISceneStore | undefined;
  /** `createSceneCatalog`'s: the server says when the listing changes. */
  isTold?: () => boolean;
  logger?: { info(message: string): void; warn(message: string): void };
}): IGalleryCatalogServices => {
  const catalog = createSceneCatalog({
    dir: path.join(userDataDir, 'gallery'),
    isTold,
    ...(logger ? { logger } : {}),
  });
  const off = catalog.subscribe(() =>
    getMainWindow()?.webContents.send('plus-gallery-catalog-changed'),
  );
  // Registration order puts the stores that hand scenes out before the
  // gallery that updates them; until it exists, a play updates nothing.
  let update: (lookId: string) => void = () => undefined;
  return {
    catalog,
    marks: createSceneMarks(),
    // `owns_scene` (premium 0115): bought or given, the maker's own, the
    // admin's everything — never Plus, which "Not mine yet" does not count.
    ownedOutright: () => {
      const store = knownStore();
      const me = accountId();
      if (!store || !me) {
        return undefined;
      }
      const owned = new Set(store.owned);
      return (scene) =>
        store.everything === true ||
        scene.authorId === me ||
        owned.has(scene.lookId);
    },
    played: (lookId) => update(lookId),
    bindPlayed: (next) => {
      update = next;
    },
    dispose: off,
  };
};
