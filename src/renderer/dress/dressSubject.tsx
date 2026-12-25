/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useMemo } from 'react';
import { resolveSceneName } from 'common/scenePacks';
import { sceneItem, lookItem, type TStoreItem } from 'common/storeSteps';
import type { IGalleryScene } from 'common/plusGallery';
import type { TranslationKey } from 'common/i18n';
import { SCENE_PRICE_CREDITS } from 'common/sceneStore';
import { lookPackName } from '../../common/lookPack';
import { lookIsTheirs, type ILookListing } from '../../common/lookStore';
import { addGalleryScene } from '../plus/galleryActions';
import { useGalleryFinder } from '../plus/galleryStore';
import { usePlusEntitled } from '../plus/GalleryParts';
import { LOOK_WHAT, lookWhat } from '../store/LookParts';
import { useLookStore } from '../store/lookStoreState';
import { useLookWear } from '../store/lookWear';
import { chooseGraphLook } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { openDress, type TDressItem } from './dressView';
import SHIPPED_LOOKS, { type IShippedLook } from './shippedLooks';

/** A look's price before the Store has said its own: never shown. */
const NO_PRICE = 0;

/** What the panel shows of the one look or scene it is open on. */
export type TDressSubject = {
  item: TDressItem;
  name: string;
  /** What it changes in the window. */
  what: TranslationKey;
  price: number;
  /** As the Store's counts and a sale's origin name it. */
  store: TStoreItem;
} & (
  | { look: ILookListing; scene?: undefined; shipped?: undefined }
  | { scene: IGalleryScene; look?: undefined; shipped?: undefined }
  /** Nobody signed in, or the Store has not answered: the app's own picture. */
  | { shipped: IShippedLook; look?: undefined; scene?: undefined }
);

/** The subject, or undefined once the Store or the gallery no longer lists it. */
export const useDressSubject = (
  item: TDressItem | undefined,
): TDressSubject | undefined => {
  const { locale } = useTranslation();
  const { listing } = useLookStore();
  const find = useGalleryFinder();
  const look =
    item?.kind === 'look'
      ? listing.find((each) => each.id === item.id)
      : undefined;
  const scene = item?.kind === 'scene' ? find(item.lookId) : undefined;
  const shipped =
    item?.kind === 'look' && !look
      ? SHIPPED_LOOKS.find((each) => each.id === item.id)
      : undefined;
  return useMemo(() => {
    if (item && shipped) {
      return {
        item,
        shipped,
        name: lookPackName(shipped.names, locale),
        what: LOOK_WHAT[shipped.kind],
        price: NO_PRICE,
        store: lookItem(shipped.id),
      };
    }
    if (item && look && look.kind !== 'newer') {
      return {
        item,
        look,
        name: lookPackName(look.names, locale),
        what: lookWhat(look.kind, look.previews),
        price: look.price,
        store: lookItem(look.id),
      };
    }
    return item && scene
      ? {
          item,
          scene,
          name: resolveSceneName(scene, locale),
          what: 'dress.what.scene',
          price: SCENE_PRICE_CREDITS,
          store: sceneItem(scene),
        }
      : undefined;
  }, [item, look, scene, shipped, locale]);
};

/** The look goes on the moment it is the account's: its file first, then on. */
function LookPutOn({
  look,
  item,
  onFailure,
}: {
  look: ILookListing;
  item: TDressItem;
  onFailure: (failed: boolean) => void;
}) {
  const wear = useLookWear(look);
  const failed = wear.state === 'downloading' && wear.failure !== undefined;
  useEffect(() => {
    onFailure(failed);
  }, [failed, onFailure]);
  useEffect(() => {
    if (wear.state === 'ready') {
      wear.wearHere();
    } else if (wear.state === 'worn') {
      openDress({ step: 'week', item });
    } else if (wear.state === 'downloading' && !wear.fetching && !failed) {
      wear.bring();
    }
  }, [wear, failed, item]);
  return null;
}

/** The scene, the same: downloaded, then on the graph. */
function ScenePutOn({
  scene,
  name,
  item,
  onFailure,
}: {
  scene: IGalleryScene;
  name: string;
  item: TDressItem;
  onFailure: (failed: boolean) => void;
}) {
  useEffect(() => {
    let isLive = true;
    addGalleryScene(scene, name)
      .then((isHere) => {
        if (isHere) {
          chooseGraphLook(scene.lookId);
        }
        if (isLive) {
          onFailure(!isHere);
          if (isHere) {
            openDress({ step: 'week', item });
          }
        }
        return undefined;
      })
      .catch(() => {
        if (isLive) {
          onFailure(true);
        }
      });
    return () => {
      isLive = false;
    };
    // Once for the scene it was opened on: its listing is renewed while it
    // downloads, and each renewal is not another download.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene.lookId]);
  return null;
}

/** Puts the subject on once it is the account's, however that came to be. */
export function PutOnOnceTheirs({
  subject,
  onFailure,
}: {
  subject: TDressSubject;
  onFailure: (failed: boolean) => void;
}) {
  const { plusMember } = useLookStore();
  const isEntitled = usePlusEntitled();
  if (subject.look) {
    return lookIsTheirs(subject.look, plusMember, Date.now()) ? (
      <LookPutOn
        look={subject.look}
        item={subject.item}
        onFailure={onFailure}
      />
    ) : null;
  }
  return isEntitled && subject.scene ? (
    <ScenePutOn
      scene={subject.scene}
      name={subject.name}
      item={subject.item}
      onFailure={onFailure}
    />
  ) : null;
}
