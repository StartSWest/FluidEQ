/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import type { IGalleryScene } from 'common/plusGallery';
import { lookIsTheirs, type ILookListing } from '../../common/lookStore';
import { addGalleryScene } from '../plus/galleryActions';
import { usePlusEntitled } from '../plus/GalleryParts';
import { useLookStore } from '../store/lookStoreState';
import { useLookWear } from '../store/lookWear';
import { chooseGraphLook } from '../utils/graphStyle';
import type { IDressSubject } from './dressLooks';

/** The look goes on the moment it is the account's: its file first, then on. */
function LookPutOn({
  look,
  onWorn,
  onFailure,
}: {
  look: ILookListing;
  onWorn: () => void;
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
      onWorn();
    } else if (wear.state === 'downloading' && !wear.fetching && !failed) {
      wear.bring();
    }
  }, [wear, failed, onWorn]);
  return null;
}

/** The scene, the same: downloaded, then on the graph. */
function ScenePutOn({
  scene,
  name,
  onWorn,
  onFailure,
}: {
  scene: IGalleryScene;
  name: string;
  onWorn: () => void;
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
            onWorn();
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

/**
 * Puts on what was on view when the week was started or the look was bought,
 * once it is the account's. Never by itself: a look bought long ago that the
 * panel happens to open on stays off until it is pressed.
 */
export default function PutOnOnceTheirs({
  subject,
  onWorn,
  onFailure,
}: {
  subject: IDressSubject;
  onWorn: () => void;
  onFailure: (failed: boolean) => void;
}) {
  const { plusMember } = useLookStore();
  const isEntitled = usePlusEntitled();
  if (subject.look) {
    return lookIsTheirs(subject.look, plusMember, Date.now()) ? (
      <LookPutOn look={subject.look} onWorn={onWorn} onFailure={onFailure} />
    ) : null;
  }
  return isEntitled && subject.scene ? (
    <ScenePutOn
      scene={subject.scene}
      name={subject.name}
      onWorn={onWorn}
      onFailure={onFailure}
    />
  ) : null;
}
