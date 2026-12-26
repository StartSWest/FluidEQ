/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import type { Translate } from 'common/i18n';
import type { IGalleryScene } from 'common/plusGallery';
import { SCENE_PRICE_CREDITS } from 'common/sceneStore';
import { sceneItem } from 'common/storeSteps';
import Glyph from '../community/Glyph';
import { useTranslation } from '../utils/I18nContext';
import BuySceneDialog from './BuySceneDialog';
import { creditsText } from './credits';
import { addGalleryScene } from './galleryActions';
import GetPlusButton from './GetPlusButton';
import PlusMark from './PlusMark';
import { plusOnSale, usePlusSubscription } from './plusSubscriptionStore';
import { noteStoreStep } from './saleFrom';
import { TASTE_SECONDS } from './SceneTaste';

interface ISceneGetProps {
  scene: IGalleryScene;
  name: string;
  /** `button small` on the scene's page, `button small subtle` on a card. */
  className: string;
  /**
   * What it says instead of "Get · 1 credit": "Keep it forever · 1 credit"
   * for a Plus member, who plays the scene already.
   */
  label?: string;
}

/**
 * "Get · 1 credit": the way a scene becomes this account's. Opens the buy
 * dialog, and once the scene is bought puts it in the looks at once — a
 * scene paid for and then still to be added was one step too many.
 */
export default function SceneGet({
  scene,
  name,
  className,
  label,
}: ISceneGetProps) {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`${className} coin-action store-get`}
        onClick={() => {
          noteStoreStep('buy', sceneItem(scene));
          setOpen(true);
        }}
      >
        <Glyph name="credit" />
        {label ??
          t('store.get', {
            credits: creditsText(t, locale, SCENE_PRICE_CREDITS),
          })}
      </button>
      {open && (
        <BuySceneDialog
          scene={scene}
          name={name}
          onClose={(bought) => {
            setOpen(false);
            if (bought) {
              addGalleryScene(scene, name).catch(() => undefined);
            }
          }}
        />
      )}
    </>
  );
}

/**
 * The line a FluidEQ scene's card and page say beside it: yours once it is,
 * and otherwise what getting it does. No scene is free for everyone
 * (Ivan, 2026-11-17), so there is no third line.
 */
export const officialLine = (t: Translate, owned: boolean): string =>
  t(owned ? 'store.scene.yours' : 'store.scene.keep');

/**
 * Over a scene's stage once its taste is over, or when there was none to
 * give: what owning it does, and — after the taste — the way to get it.
 */
export function SceneLockedVeil({
  scene,
  name,
  tasted,
}: {
  scene: IGalleryScene;
  name: string;
  tasted: boolean;
}) {
  const { t } = useTranslation();
  const plus = usePlusSubscription();
  // A Plus member is never asked to get a scene Plus already plays: the
  // stage says so in Plus's own chip (Ivan, 2026-11-29: "instead of saying
  // this show playing with plus or something nice with nice icon and chip").
  if (plus?.subscribed) {
    return (
      <span className="gallery-preview__plus is-plus">
        <span className="gallery-preview__plus-chip">
          <PlusMark />
          {t('subscription.veil.withPlus')}
        </span>
      </span>
    );
  }
  return (
    <span className={`gallery-preview__plus${tasted ? ' is-tasted' : ''}`}>
      <Glyph name="credit" />
      <span className="gallery-preview__plus-text">
        {tasted
          ? t('store.scene.tasted', { seconds: TASTE_SECONDS })
          : t('store.scene.locked')}
      </span>
      {tasted && (
        <SceneGet scene={scene} name={name} className="button small" />
      )}
      {/* The other way in, quiet beside the credit: Plus plays this one
          and every other. */}
      {tasted && plus && plusOnSale(plus) && (
        <GetPlusButton
          label={t('subscription.get')}
          className="button small subtle"
        />
      )}
    </span>
  );
}
