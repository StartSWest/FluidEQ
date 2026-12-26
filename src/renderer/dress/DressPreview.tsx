/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ScenePicture } from '../plus/GalleryParts';
import useShownPreviews from '../store/lookPictureSide';
import { LookPicture } from '../store/LookParts';
import { hasSkinPhotos, SkinReelAlone } from '../store/SkinReel';
import type { ILookListing } from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import { useDressSubject, type TDressSubject } from './dressSubject';
import { openDress, useDressView } from './dressView';

function LookShot({ look }: { look: ILookListing }) {
  const [picture] = useShownPreviews(look);
  return hasSkinPhotos(look) ? (
    <SkinReelAlone key={look.id} look={look} />
  ) : (
    <LookPicture pack={look.id} preview={picture} />
  );
}

/** The subject's picture: the app's own, the Store's or the gallery's. */
function Shot({ subject }: { subject: TDressSubject }) {
  if (subject.shipped) {
    return (
      <img
        className="dress-preview__shipped"
        src={subject.shipped.src}
        alt=""
        draggable={false}
      />
    );
  }
  return subject.look ? (
    <LookShot look={subject.look} />
  ) : (
    <ScenePicture scene={subject.scene} />
  );
}

/**
 * The look the panel is open on, large over the page beside it: its own Store
 * picture, since the look itself reaches this computer only once it is the
 * account's. A press beside it, or Escape, goes back to the looks.
 */
export default function DressPreview() {
  const { t } = useTranslation();
  const view = useDressView();
  const item = view?.step === 'item' ? view.item : undefined;
  const subject = useDressSubject(item);
  const isUp = subject !== undefined;
  useEffect(() => {
    if (!isUp) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      // A dialog over it answers its own Escape first.
      if (
        event.key === 'Escape' &&
        document.querySelector('[aria-modal="true"]') === null
      ) {
        openDress({ step: 'shelf' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUp]);
  if (!subject) {
    return null;
  }
  // On the body: the panel's own column holds a fixed box to itself, and this
  // stands over the page beside it.
  return createPortal(
    <div className="dress-preview">
      <button
        type="button"
        className="dress-preview__ground"
        aria-label={t('dress.others')}
        tabIndex={-1}
        onClick={() => openDress({ step: 'shelf' })}
      />
      <figure
        className={`dress-preview__figure dress-preview__figure--${(subject.look ?? subject.shipped)?.kind ?? 'scene'}${subject.look && hasSkinPhotos(subject.look) ? ' dress-preview__figure--photos' : ''}`}
      >
        <figcaption>{t('dress.preview', { name: subject.name })}</figcaption>
        <Shot subject={subject} />
      </figure>
    </div>,
    document.body,
  );
}
