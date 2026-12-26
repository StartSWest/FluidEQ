/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState, type FocusEvent } from 'react';
import type { ILookListing } from '../../common/lookStore';
import type { TSkinPage } from '../../common/skinPhotos';
import { useTranslation } from '../utils/I18nContext';
import useDocumentShown from '../utils/useDocumentShown';
import { LookPicture } from './LookParts';
import SKIN_PAGE_NAME from './skinPageNames';
import { useLookPreview } from './useLookPreview';

/** Whether a look's pictures are the photos of a skin's filters. */
export const hasSkinPhotos = (look: ILookListing): boolean =>
  look.previews.some(({ photo }) => photo !== undefined);

/** Held while the pointer or the keyboard is on the photos. */
export const useReelHold = () => {
  const [held, setHeld] = useState(false);
  return {
    held,
    handlers: {
      onPointerEnter: () => setHeld(true),
      onPointerLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setHeld(false);
        }
      },
    },
  };
};

export type TReelHold = ReturnType<typeof useReelHold>;

/**
 * One photo over the one before it, so that a change is a dissolve and the
 * box is never empty: the photo in front comes in when its sheet is here, and
 * the sheet of the next is asked for meanwhile.
 */
function Photos({
  look,
  at,
  fill = false,
}: {
  look: ILookListing;
  at: number;
  /** Cover the box they are given; otherwise the photo gives its shape. */
  fill?: boolean;
}) {
  const { previews } = look;
  const [turn, setTurn] = useState({ at, was: at });
  if (turn.at !== at) {
    setTurn({ at, was: turn.at });
  }
  useLookPreview(look.id, previews[(at + 1) % previews.length]);
  return (
    <>
      <LookPicture pack={look.id} preview={previews[turn.was]} fill={fill} />
      <LookPicture
        key={at}
        pack={look.id}
        preview={previews[at]}
        className="skin-reel__photo"
        fill
      />
    </>
  );
}

/**
 * A DSP skin's filters, photo by photo, changing by themselves (Ivan,
 * 2026-12-25: "poner como previews que se vayan cambiando"). The next one
 * comes when the line under the photo has filled, that fill's own animation
 * ending and never a clock, as the Store's cover flow turns; the line starts
 * once the photo is here, or the names would run ahead of a slow connection.
 * It waits while the photos are being looked at closely, and under reduced
 * motion there is no line and the arrows turn them.
 */
export default function SkinReel({
  look,
  shown,
  onShow,
  hold,
}: {
  look: ILookListing;
  shown: number;
  onShow: (index: number) => void;
  hold: TReelHold;
}) {
  const { t } = useTranslation();
  const isSeen = useDocumentShown();
  const isHere = useLookPreview(look.id, look.previews[shown]) !== undefined;
  const count = look.previews.length;
  const photo = look.previews[shown]?.photo;
  const step = (by: number) => onShow((shown + by + count) % count);
  return (
    <div
      className={`skin-reel${hold.held ? ' is-held' : ''}`}
      onPointerEnter={hold.handlers.onPointerEnter}
      onPointerLeave={hold.handlers.onPointerLeave}
      onFocus={hold.handlers.onFocus}
      onBlur={hold.handlers.onBlur}
    >
      <div className="skin-reel__frame">
        <Photos look={look} at={shown} />
        <span className="skin-reel__track" aria-hidden="true">
          {isSeen && isHere && (
            <span
              key={shown}
              className="skin-reel__wait"
              onAnimationEnd={() => step(1)}
            />
          )}
        </span>
      </div>
      <div className="skin-reel__bar">
        <span className="skin-reel__name">
          {photo && t(SKIN_PAGE_NAME[photo.page])}
        </span>
        <span className="skin-reel__count">{`${shown + 1} / ${count}`}</span>
        <button
          type="button"
          className="themes-flow__arrow"
          aria-label={t('lookStore.parade.previous')}
          onClick={() => step(-1)}
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M11 3.5 5.5 9l5.5 5.5" />
          </svg>
        </button>
        <button
          type="button"
          className="themes-flow__arrow"
          aria-label={t('lookStore.parade.next')}
          onClick={() => step(1)}
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M7 3.5 12.5 9 7 14.5" />
          </svg>
        </button>
      </div>
    </div>
  );
}

/** The reel where nothing else shows its photos: beside the DSP's own looks. */
export function SkinReelAlone({ look }: { look: ILookListing }) {
  const [shown, setShown] = useState(0);
  const hold = useReelHold();
  return <SkinReel look={look} shown={shown} onShow={setShown} hold={hold} />;
}

/**
 * The photos in a skin's card while it is pointed at, each a moment, with its
 * filter named: the card's one turn to play (`onePlaying.ts`), from the first
 * photo each time. It waits while the card's keys are pointed at: Wear opens
 * the filter in the photo.
 */
export function SkinCardReel({
  look,
  held = false,
  onPhoto,
}: {
  look: ILookListing;
  held?: boolean;
  /** The filter in the photo now, and none once the photos are gone. */
  onPhoto?: (page: TSkinPage | undefined) => void;
}) {
  const { t } = useTranslation();
  const [at, setAt] = useState(0);
  const isHere = useLookPreview(look.id, look.previews[at]) !== undefined;
  const photo = look.previews[at]?.photo;
  const page = photo?.page;
  useEffect(() => {
    onPhoto?.(page);
    return () => onPhoto?.(undefined);
  }, [onPhoto, page]);
  return (
    <span className={`skin-reel skin-reel--card${held ? ' is-held' : ''}`}>
      <Photos look={look} at={at} fill />
      <span className="skin-reel__tag">
        {photo && t(SKIN_PAGE_NAME[photo.page])}
      </span>
      <span className="skin-reel__track">
        {isHere && (
          <span
            key={at}
            className="skin-reel__wait"
            onAnimationEnd={() => setAt((at + 1) % look.previews.length)}
          />
        )}
      </span>
    </span>
  );
}
