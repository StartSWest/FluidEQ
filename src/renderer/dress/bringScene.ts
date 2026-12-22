/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { LocaleCode } from 'common/i18n';
import { resolveSceneName } from 'common/scenePacks';
import { addGalleryScene } from '../plus/galleryActions';
import { findGalleryScene } from '../plus/galleryStore';
import { OPENING_SORT } from '../plus/plusNavigation';
import type { ISceneHint } from './weekOutfit';

/** What the gallery needs to find this scene again, while a list holds it. */
export const sceneHint = (
  lookId: string,
  locale: LocaleCode,
): ISceneHint | undefined => {
  const scene = findGalleryScene(lookId);
  return scene
    ? { authorId: scene.authorId, name: resolveSceneName(scene, locale) }
    : undefined;
};

/**
 * Brings a scene the window wore back to this computer: its download went
 * with the week. The gallery is asked for it by name, so what comes is the
 * version it has now. Answers whether it is here.
 */
export default async function bringScene(
  lookId: string,
  hint: ISceneHint | undefined,
): Promise<boolean> {
  let scene = findGalleryScene(lookId);
  if (!scene && hint) {
    const found = await window.electron?.ipcRenderer?.listGallery?.({
      sort: OPENING_SORT,
      authorId: hint.authorId,
      query: hint.name,
    });
    scene = found?.ok
      ? found.scenes.find((each) => each.lookId === lookId)
      : undefined;
  }
  return scene ? addGalleryScene(scene, hint?.name ?? '') : false;
}
