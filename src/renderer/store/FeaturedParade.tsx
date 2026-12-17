/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGalleryScene } from 'common/plusGallery';
import { resolveSceneName } from 'common/scenePacks';
import { lookPackName } from '../../common/lookPack';
import {
  previewsForSide,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import { ScenePicture } from '../plus/GalleryParts';
import { openPlusPlace } from '../plus/plusNavigation';
import { useTranslation } from '../utils/I18nContext';
import CoverFlow, { type ICoverFlowItem } from './CoverFlow';
import { kindKeyOf, LookPicture } from './LookParts';

/**
 * Kinds whose Store picture is the piece alone on a clear ground (a knob, a
 * handle, a meter's column, a wave's strip, a graph's lines): shown whole in
 * the card, where filling it would cut them. A theme's or a skin's picture is
 * a window and fills it.
 */
const WHOLE: ReadonlySet<TLookListingKind> = new Set([
  'knob',
  'slider',
  'meter',
  'wave',
  'graph',
]);

/** The scene's id in the flow, apart from every look's. */
const SCENE_ID = 'scene';

/**
 * What a member's Featured opens on (Ivan, 2026-12-16, of the three tiles
 * left there once the themes band went for members: "la session de
 * destacada debe ser mejor esta muy basical de ser un card arriba parecido
 * al del carousel pero super con bg y las cosas"; his pick, "B desfile"):
 * the newest scene and the newest look of every kind, as one cover flow on
 * the themes band's night stage, each card saying what it is. The front one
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
      items.push({
        id: look.id,
        name: lookPackName(look.names, locale),
        kind: t(kindKeyOf(look.kind)),
        picture: (
          <LookPicture
            pack={look.id}
            // The band's stage is night whatever the window's Brightness, so
            // each look shows the picture taken on a dark window.
            preview={previewsForSide(look.previews, 'dark')[0]}
            className={WHOLE.has(look.kind) ? 'look-picture--whole' : undefined}
            fill
          />
        ),
      });
    });
  }
  return (
    <section
      className="themes-band themes-band--flow themes-band--parade"
      aria-labelledby="featured-parade-title"
    >
      <div className="themes-band__words">
        <span className="themes-band__eyebrow">{t('lookStore.new')}</span>
        <h3 id="featured-parade-title" className="themes-band__title">
          {t('lookStore.place.featured.blurb')}
        </h3>
        <p className="themes-band__body">{t('lookStore.parade.body')}</p>
        <div className="themes-band__keys">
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
        </div>
      </div>
      <CoverFlow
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
        previousLabel={t('lookStore.parade.previous')}
        nextLabel={t('lookStore.parade.next')}
      />
    </section>
  );
}
