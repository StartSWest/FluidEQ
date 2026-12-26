/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ReactNode } from 'react';
import { resolveSceneName } from 'common/scenePacks';
import type { IGalleryScene } from 'common/plusGallery';
import { lookPackName } from '../../common/lookPack';
import { lookIsTheirs, type ILookListing } from '../../common/lookStore';
import { addGalleryScene, useAddingScenes } from '../plus/galleryActions';
import { ScenePicture, usePlusEntitled } from '../plus/GalleryParts';
import useShownPreviews from '../store/lookPictureSide';
import { LookPicture } from '../store/LookParts';
import { useLookStore } from '../store/lookStoreState';
import { useLookWear, useWearOnArrival, wearWhenHere } from '../store/lookWear';
import { chooseGraphLook, useSelectedLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import { openDress } from './dressView';
import type { IShippedLook } from './shippedLooks';

/** A look or a scene as a picture with its name: one press. */
function Tile({
  name,
  kind,
  isWorn,
  isComing,
  onPress,
  children,
}: {
  name: string;
  /** Sets the picture's shape (`DressPanel.scss`). */
  kind: string;
  isWorn: boolean;
  isComing: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`dress-tile dress-tile--${kind}${isWorn ? ' is-worn' : ''}${isComing ? ' is-coming' : ''}`}
      aria-pressed={isWorn}
      aria-busy={isComing}
      onClick={onPress}
    >
      <span className="dress-tile__picture">{children}</span>
      <span className="dress-tile__name">{name}</span>
    </button>
  );
}

/**
 * A look of the Store. The account's to wear, a press puts it on where it
 * stands, bringing its file first; otherwise the press opens it, picture and
 * offer.
 */
export function LookTile({ look }: { look: ILookListing }) {
  const { locale } = useTranslation();
  const { plusMember } = useLookStore();
  const [picture] = useShownPreviews(look);
  const wear = useLookWear(look);
  useWearOnArrival(look, wear);
  const press = () => {
    if (!lookIsTheirs(look, plusMember, Date.now())) {
      openDress({ step: 'item', item: { kind: 'look', id: look.id } });
    } else if (wear.state === 'ready') {
      wear.wearHere();
    } else if (wear.state === 'downloading') {
      // One being dressed goes on by itself once it is whole.
      if (wear.dressing === undefined) {
        wearWhenHere(look.id);
      }
      wear.bring();
    }
  };
  return (
    <Tile
      name={lookPackName(look.names, locale)}
      kind={look.kind}
      isWorn={wear.state === 'worn'}
      isComing={wear.state === 'downloading' && wear.fetching}
      onPress={press}
    >
      <LookPicture pack={look.id} preview={picture} fill />
    </Tile>
  );
}

/** A look as the app ships its picture, for somebody with no account. */
export function ShippedTile({ look }: { look: IShippedLook }) {
  const { locale } = useTranslation();
  return (
    <Tile
      name={lookPackName(look.names, locale)}
      kind={look.kind}
      isWorn={false}
      isComing={false}
      onPress={() =>
        openDress({ step: 'item', item: { kind: 'look', id: look.id } })
      }
    >
      <img
        className="dress-tile__shipped"
        src={look.src}
        alt=""
        draggable={false}
      />
    </Tile>
  );
}

/** A scene of the gallery, beside the graph styles: it plays on the graph too. */
export function SceneTile({ scene }: { scene: IGalleryScene }) {
  const { locale } = useTranslation();
  const isTheirs = usePlusEntitled();
  const adding = useAddingScenes();
  const isWorn = useSelectedLookId() === scene.lookId;
  const name = resolveSceneName(scene, locale);
  const press = () => {
    if (!isTheirs) {
      openDress({
        step: 'item',
        item: { kind: 'scene', lookId: scene.lookId },
      });
      return;
    }
    addGalleryScene(scene, name)
      .then((isHere) => {
        if (isHere) {
          chooseGraphLook(scene.lookId);
        }
        return undefined;
      })
      .catch(() => undefined);
  };
  return (
    <Tile
      name={name}
      kind="scene"
      isWorn={isWorn}
      isComing={adding.has(scene.lookId)}
      onPress={press}
    >
      <ScenePicture scene={scene} />
    </Tile>
  );
}
