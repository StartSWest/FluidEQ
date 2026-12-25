/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import type {
  ILookListing,
  ILookPreviewRef,
  TPreviewSide,
} from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import { LookPicture } from './LookParts';
import SKIN_PAGE_NAME from './skinPageNames';
import type { TReelHold } from './SkinReel';

const SIDE_KEY: Record<TPreviewSide, TranslationKey> = {
  dark: 'lookStore.page.side.dark',
  light: 'lookStore.page.side.light',
};

/** The side of the window this is drawn on. */
export const useWindowSide = (): TPreviewSide =>
  useLightWindow() ? 'light' : 'dark';

/**
 * Where a picture is first shown: the first one drawn for this window's side,
 * or for both.
 */
export const firstForSide = (
  previews: readonly ILookPreviewRef[],
  side: TPreviewSide,
): number =>
  Math.max(
    0,
    previews.findIndex(
      (preview) => preview.side === undefined || preview.side === side,
    ),
  );

/**
 * The ground a picture of the other side stands on. A knob's, a slider's or a
 * graph style's picture is drawn on a see-through ground for one side of the
 * window: on this window's side it stands on the window's own colours; drawn
 * for the other side, it stands on that side's ground, or a light window's
 * dark handle would sit on a dark plate.
 */
export const groundClass = (
  preview: ILookPreviewRef | undefined,
  side: TPreviewSide,
): string =>
  preview?.side !== undefined && preview.side !== side
    ? ` is-ground-${preview.side}`
    : '';

/**
 * A look's pictures on its page, the one on the stage ringed (Ivan,
 * 2026-12-14, the look page's option A: "the picture and a card of the same
 * height"). A knob's, a slider's or a graph style's are the window's two
 * sides, each named; a theme's or a DSP skin's are pictures of the window
 * wearing it, or every filter's photo with the filter's name.
 */
export default function LookSides({
  look,
  shown,
  onShow,
  hold,
}: {
  look: ILookListing;
  shown: number;
  onShow: (index: number) => void;
  /** What holds a reel of these pictures while they are looked at. */
  hold?: TReelHold;
}) {
  const { t } = useTranslation();
  const side = useWindowSide();
  const { previews } = look;
  const sided = previews.some((preview) => preview.side !== undefined);
  const title = t(sided ? 'lookStore.page.sides' : 'lookStore.page.pictures');
  return (
    <div
      className="look-sides"
      onPointerEnter={hold?.handlers.onPointerEnter}
      onPointerLeave={hold?.handlers.onPointerLeave}
      onFocus={hold?.handlers.onFocus}
      onBlur={hold?.handlers.onBlur}
    >
      <span className="look-sides__title">{title}</span>
      <div className="look-sides__row" role="group" aria-label={title}>
        {previews.map((preview, index) => {
          const named =
            (preview.photo && SKIN_PAGE_NAME[preview.photo.page]) ??
            (preview.side && SIDE_KEY[preview.side]);
          const name = named
            ? t(named)
            : t('lookStore.page.photo', {
                number: String(index + 1),
                count: String(previews.length),
              });
          return (
            <button
              key={`${preview.sha12}-${preview.photo?.page ?? ''}`}
              type="button"
              className={`look-sides__tile${index === shown ? ' is-on' : ''}${groundClass(preview, side)}`}
              aria-pressed={index === shown}
              aria-label={name}
              onClick={() => onShow(index)}
            >
              <LookPicture pack={look.id} preview={preview} fill />
              {named && (
                <span className="look-sides__label" aria-hidden="true">
                  {name}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
