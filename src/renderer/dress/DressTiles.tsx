/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useRef, useState } from 'react';
import type { IGalleryScene } from 'common/plusGallery';
import { lookIsTheirs, type ILookListing } from '../../common/lookStore';
import { addGalleryScene, useAddingScenes } from '../plus/galleryActions';
import { usePlusEntitled } from '../plus/GalleryParts';
import { noteStoreStep } from '../plus/saleFrom';
import { useLookStore } from '../store/lookStoreState';
import { useLookWear, useWearOnArrival, wearWhenHere } from '../store/lookWear';
import { chooseGraphLook, useSelectedLookId } from '../utils/graphStyle';
import { useTranslation } from '../utils/I18nContext';
import observeShown from '../utils/observeShown';
import type { IDressSubject } from './dressLooks';
import { putAwayDressPicture, showInDress } from './dressView';
import SubjectPicture from './SubjectPicture';

/** Once it has been in sight, for good: a picture far down is not asked for. */
const useHasBeenSeen = () => {
  const ref = useRef<HTMLButtonElement>(null);
  const [hasBeen, setHasBeen] = useState(false);
  useEffect(() => {
    const element = ref.current;
    return element && !hasBeen
      ? observeShown(element, (isShown) => {
          if (isShown) {
            setHasBeen(true);
          }
        })
      : undefined;
  }, [hasBeen]);
  return { ref, hasBeen };
};

/** What it does to the window, its name and what it is: one press. */
function Tile({
  subject,
  isOnView,
  isWorn = false,
  isComing = false,
  onPress,
}: {
  subject: IDressSubject;
  isOnView: boolean;
  isWorn?: boolean;
  isComing?: boolean;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const { ref, hasBeen } = useHasBeenSeen();
  return (
    <button
      ref={ref}
      type="button"
      className={`dress-tile dress-tile--${subject.kind}${isOnView ? ' is-on-view' : ''}${isWorn ? ' is-worn' : ''}${isComing ? ' is-coming' : ''}`}
      aria-pressed={isWorn || isOnView}
      aria-busy={isComing}
      title={subject.name}
      onClick={onPress}
    >
      <span className="dress-tile__picture">
        {hasBeen && <SubjectPicture subject={subject} />}
        {isWorn && (
          <span className="dress-tile__worn">{t('lookStore.page.worn')}</span>
        )}
      </span>
      <span className="dress-tile__name">{subject.name}</span>
      {/* A theme's shelf is headed so, and its picture is a whole window. */}
      {subject.kind !== 'theme' && (
        <span className="dress-tile__kind">{t(subject.kindKey)}</span>
      )}
    </button>
  );
}

interface ITileProps {
  subject: IDressSubject;
  isOnView: boolean;
}

/**
 * A look of the Store. The account's to wear, a press puts it on where it
 * stands, bringing its file first; otherwise the press shows it large.
 */
function LookTile({
  subject,
  isOnView,
  look,
}: ITileProps & { look: ILookListing }) {
  const { plusMember } = useLookStore();
  const wear = useLookWear(look);
  useWearOnArrival(look, wear);
  const press = () => {
    if (!lookIsTheirs(look, plusMember, Date.now())) {
      // For the Store's anonymous daily counts, as a look's own page notes it.
      noteStoreStep('opened', subject.store);
      showInDress(subject.item);
      return;
    }
    // It is seen on the window itself.
    putAwayDressPicture();
    if (wear.state === 'ready') {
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
      subject={subject}
      isOnView={isOnView}
      isWorn={wear.state === 'worn'}
      isComing={wear.state === 'downloading' && wear.fetching}
      onPress={press}
    />
  );
}

/** A scene of the gallery, beside the graph styles: it plays on the graph too. */
function SceneTile({
  subject,
  isOnView,
  scene,
}: ITileProps & { scene: IGalleryScene }) {
  const isTheirs = usePlusEntitled();
  const adding = useAddingScenes();
  const isWorn = useSelectedLookId() === scene.lookId;
  const press = () => {
    if (!isTheirs) {
      // For the Store's anonymous daily counts, as a look's own page notes it.
      noteStoreStep('opened', subject.store);
      showInDress(subject.item);
      return;
    }
    putAwayDressPicture();
    addGalleryScene(scene, subject.name)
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
      subject={subject}
      isOnView={isOnView}
      isWorn={isWorn}
      isComing={adding.has(scene.lookId)}
      onPress={press}
    />
  );
}

/** Whichever it is; one that only comes with the app is looked at and no more. */
export default function SubjectTile({ subject, isOnView }: ITileProps) {
  if (subject.look) {
    return (
      <LookTile subject={subject} isOnView={isOnView} look={subject.look} />
    );
  }
  if (subject.scene) {
    return (
      <SceneTile subject={subject} isOnView={isOnView} scene={subject.scene} />
    );
  }
  return (
    <Tile
      subject={subject}
      isOnView={isOnView}
      onPress={() => showInDress(subject.item)}
    />
  );
}
