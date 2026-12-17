/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { resolveSceneName } from 'common/scenePacks';
import ParadeBand from '../store/ParadeBand';
import { useTranslation } from '../utils/I18nContext';
import { ScenePicture } from './GalleryParts';
import { useGalleryList } from './galleryStore';
import { openGalleryPage } from './plusNavigation';

/** The gallery's own newest list, the one Featured reads too. */
const NEWEST = { sort: 'new' } as const;

/** How many of the newest scenes the parade holds. */
const PARADE = 8;

/**
 * The head of the Scenes gallery for a member (Ivan, 2026-12-17: "show me
 * destacados on each page", "Scenes too"): the newest scenes as Featured's
 * parade shows them, each opening its page. Somebody without Plus has the
 * offer there instead (`PlusGalleryHead`).
 *
 * It stands at its own height from the first frame and fills when the
 * gallery answers, so nothing under it moves.
 */
export default function SceneParade() {
  const { t, locale } = useTranslation();
  const { list } = useGalleryList(NEWEST);
  const scenes = list.scenes.slice(0, PARADE);
  return (
    <ParadeBand
      titleId="scene-parade-title"
      title={t('lookStore.shelfParade.title.scene')}
      body={t('lookStore.shelfParade.body.scene')}
      items={scenes.map((scene) => ({
        id: scene.lookId,
        name: resolveSceneName(scene, locale),
        picture: (
          <ScenePicture scene={scene} className="look-showcase__scene" />
        ),
      }))}
      onOpen={(id) => {
        const scene = scenes.find(({ lookId }) => lookId === id);
        if (scene) {
          openGalleryPage({ kind: 'scene', scene, from: NEWEST });
        }
      }}
    />
  );
}
