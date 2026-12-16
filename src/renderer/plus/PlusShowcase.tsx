/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import {
  lookInPlus,
  previewsForSide,
  type ILookListing,
  type TLookListingKind,
} from '../../common/lookStore';
import { lookPackName } from '../../common/lookPack';
import { LookPicture } from '../store/LookParts';
import { useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import { ScenePicture } from './GalleryParts';
import { useGalleryList } from './galleryStore';
import { OPENING_SORT } from './plusNavigation';

/** How many of the newest scenes the showcase shows: one row of three. */
const SCENES = 3;

/**
 * The kinds of look shown, one each, in the order they lay out three across:
 * the meter, tall, stands down the third column beside two rows of the
 * others, and the wave, wide and low, takes the last row.
 */
const LOOK_KINDS: readonly {
  kind: TLookListingKind;
  name: TranslationKey;
}[] = [
  { kind: 'rack', name: 'lookStore.place.rack' },
  { kind: 'knob', name: 'lookStore.place.knobs' },
  { kind: 'meter', name: 'lookStore.place.meters' },
  { kind: 'slider', name: 'lookStore.place.sliders' },
  { kind: 'graph', name: 'lookStore.place.graphs' },
  { kind: 'wave', name: 'lookStore.place.waves' },
];

/**
 * What Plus brings, shown rather than said, down the Get Plus sheet's left
 * side (Ivan, 2026-12-16: "this screen needs to be more amazing similar to the
 * one we have in fluidwallpaper with pics and nice look", then "B
 * escaparate"): the newest scenes, two window themes in Plus, and one look of
 * each kind in Plus, every one under the Store's own name for it.
 *
 * Only what Plus holds today: a kind with nothing in Plus yet is left out,
 * never shown with a picture Plus does not give. Pictures only, never a
 * scene running; every place keeps its shape from the first frame, so
 * nothing moves as the pictures arrive.
 */
export default function PlusShowcase() {
  const { t, locale } = useTranslation();
  const side = useLightWindow() ? 'light' : 'dark';
  const { list } = useGalleryList({ sort: OPENING_SORT });
  const { listing } = useLookStore();
  const now = Date.now();
  const inPlus = listing.filter((look) => lookInPlus(look, now));
  const themes = inPlus.filter((look) => look.kind === 'theme').slice(0, 2);
  const looks = LOOK_KINDS.flatMap(({ kind, name }) => {
    const look = inPlus.find((each) => each.kind === kind);
    return look ? [{ look, name }] : [];
  });
  const picture = (look: ILookListing, className: string) => (
    <LookPicture
      pack={look.id}
      preview={previewsForSide(look.previews, side)[0]}
      className={className}
      fill
    />
  );

  return (
    <div className="plus-showcase" aria-hidden="true">
      {list.scenes.length > 0 && (
        <section className="plus-showcase__kind">
          <p className="plus-showcase__head">
            <span>{t('lookStore.place.scenes')}</span>
            <span>{t('plus.visualizers.blurb')}</span>
          </p>
          <div className="plus-showcase__scenes">
            {list.scenes.slice(0, SCENES).map((scene) => (
              <span key={scene.lookId} className="plus-showcase__tile">
                <ScenePicture scene={scene} />
              </span>
            ))}
          </div>
        </section>
      )}
      {themes.length > 0 && (
        <section className="plus-showcase__kind">
          <p className="plus-showcase__head">
            <span>{t('lookStore.place.theme')}</span>
            <span>{t('lookStore.place.theme.blurb')}</span>
          </p>
          <div className="plus-showcase__themes">
            {themes.map((look) => (
              <span key={look.id} className="plus-showcase__theme">
                {picture(look, 'plus-showcase__picture')}
                <span className="plus-showcase__name">
                  {lookPackName(look.names, locale)}
                </span>
              </span>
            ))}
          </div>
        </section>
      )}
      {looks.length > 0 && (
        <section className="plus-showcase__kind">
          <div className="plus-showcase__looks">
            {looks.map(({ look, name }) => (
              <span
                key={look.id}
                className={`plus-showcase__look plus-showcase__look--${look.kind}`}
              >
                {picture(look, 'plus-showcase__picture')}
                <span className="plus-showcase__name">{t(name)}</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
