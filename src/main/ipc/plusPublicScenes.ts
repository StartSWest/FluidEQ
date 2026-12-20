import { ipcMain } from 'electron';
import type { IPublicScene } from '../../common/publicScenes';
import { sceneRefOf } from '../plus/galleryAccess';
import type { IGalleryClip } from '../plus/galleryClip';
import { createPictureDiskCache } from '../plus/pictureDiskCache';
import { createPublicScenes } from '../plus/publicScenes';
import type { ISceneCatalog } from '../plus/sceneCatalog';

/**
 * The gallery's public posters and clips for the Scenes page before signing
 * in (`plus/publicScenes.ts`). Nothing here needs an account, and nothing
 * here can reach a scene's code: the window names a scene, and main fetches
 * only the picture and the clip the catalog names for it.
 */

/** Posters kept on disk: a 640-wide WebP is some 30-60 KB. */
const POSTER_DISK_BYTES = 16 * 1024 * 1024;

export const registerPublicScenesIpc = ({
  catalog,
  posterDir,
  logger,
}: {
  catalog: Pick<ISceneCatalog, 'scenes' | 'find' | 'revalidate'>;
  posterDir: string;
  logger?: { warn(message: string): void };
}): { dispose(): void } => {
  const scenes = createPublicScenes({
    catalog,
    posters: createPictureDiskCache({
      dir: posterDir,
      maxBytes: POSTER_DISK_BYTES,
    }),
    ...(logger ? { logger } : {}),
  });

  ipcMain.handle(
    'plus-public-scenes',
    (_event, limit: unknown): Promise<IPublicScene[]> =>
      typeof limit === 'number' && Number.isSafeInteger(limit)
        ? scenes.list(limit)
        : Promise.resolve([]),
  );
  ipcMain.handle(
    'plus-public-poster',
    (_event, authorId: unknown, sceneId: unknown) => {
      const ref = sceneRefOf(authorId, sceneId);
      return ref ? scenes.poster(ref.authorId, ref.packId) : undefined;
    },
  );
  ipcMain.handle(
    'plus-public-clip',
    (
      _event,
      authorId: unknown,
      sceneId: unknown,
    ): Promise<IGalleryClip | undefined> | undefined => {
      const ref = sceneRefOf(authorId, sceneId);
      return ref ? scenes.clip(ref.authorId, ref.packId) : undefined;
    },
  );

  return {
    dispose: () => {
      ipcMain.removeHandler('plus-public-scenes');
      ipcMain.removeHandler('plus-public-poster');
      ipcMain.removeHandler('plus-public-clip');
    },
  };
};
