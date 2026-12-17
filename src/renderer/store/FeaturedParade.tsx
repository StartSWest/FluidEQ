/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGalleryScene } from 'common/plusGallery';
import { resolveSceneName } from 'common/scenePacks';
import { lookPackName } from '../../common/lookPack';
import type { ILookListing } from '../../common/lookStore';
import { ScenePicture } from '../plus/GalleryParts';
import { openPlusPlace } from '../plus/plusNavigation';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import type { ICoverFlowItem } from './CoverFlow';
import { kindKeyOf } from './LookParts';
import lookFlowItem from './lookFlowItem';
import ParadeBand from './ParadeBand';

/** The scene's id in the flow, apart from every look's. */
const SCENE_ID = 'scene';

/**
 * What a member's Featured opens on (Ivan, 2026-12-16, of the three tiles
 * left there once the themes band went for members: "la session de
 * destacada debe ser mejor esta muy basical de ser un card arriba parecido
 * al del carousel pero super con bg y las cosas"; his pick, "B desfile"):
 * the newest scene and the newest look of every kind, as one cover flow on
 * the themes band's card, each card saying what it is. The front one
 * opens its page.
 *
 * Its size is the band's from the first frame: until the gallery has said
 * which scene is newest the stage stands empty at its own height, so nothing
 * moves when the cards come.
 */
export default function FeaturedParade({
  scene,
  looks,
  ready,
  onOpenLook,
  onOpenScene,
}: {
  /** The newest scene, once the gallery has answered. */
  scene: IGalleryScene | undefined;
  /** The newest look of each kind, in the shelves' order. */
  looks: ILookListing[];
  /** Whether the gallery has answered: until then nothing is shown in it. */
  ready: boolean;
  onOpenLook: (id: string) => void;
  onOpenScene: (scene: IGalleryScene) => void;
}) {
  const { t, locale } = useTranslation();
  const side = useLightWindow() ? 'light' : 'dark';
  const items: ICoverFlowItem[] = [];
  if (ready && scene) {
    items.push({
      id: SCENE_ID,
      name: resolveSceneName(scene, locale),
      kind: t('lookStore.kind.scene'),
      picture: <ScenePicture scene={scene} className="look-showcase__scene" />,
    });
  }
  if (ready) {
    looks.forEach((look) => {
      items.push(
        lookFlowItem(
          look,
          lookPackName(look.names, locale),
          side,
          t(kindKeyOf(look.kind)),
        ),
      );
    });
  }
  return (
    <ParadeBand
      titleId="featured-parade-title"
      title={t('lookStore.place.featured.blurb')}
      body={t('lookStore.parade.body')}
      items={items}
      onOpen={(id) => {
        if (id === SCENE_ID) {
          if (scene) {
            onOpenScene(scene);
          }
        } else {
          onOpenLook(id);
        }
      }}
      keys={
        <>
          <button
            type="button"
            className="button small"
            onClick={() => openPlusPlace('visualizers')}
          >
            {t('lookStore.parade.scenes')}
          </button>
          <button
            type="button"
            className="button small subtle"
            onClick={() => openPlusPlace('theme')}
          >
            {t('lookStore.parade.themes')}
          </button>
        </>
      }
    />
  );
}
