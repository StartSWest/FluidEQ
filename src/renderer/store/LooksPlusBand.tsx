/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import type { TLookPackKind } from '../../common/lookPack';
import { lookPackName } from '../../common/lookPack';
import { lookInPlus, type ILookListing } from '../../common/lookStore';
import SaleFrom from '../plus/saleFrom';
import { useTranslation } from '../utils/I18nContext';
import LookCardFace from './LookCardFace';
import { LOOK_WHAT } from './LookParts';
import LookPlusWords from './LookPlusWords';
import { useLookStore } from './lookStoreState';

/** How many of the shelf's looks in Plus stand beside the band's words. */
const FAN = 3;

/** Each kind's shelf, as the band's eyebrow names it. */
const SHELF_NAME: Record<TLookPackKind, TranslationKey> = {
  theme: 'lookStore.place.theme',
  rack: 'lookStore.place.rack',
  knob: 'lookStore.place.knobs',
  slider: 'lookStore.place.sliders',
  graph: 'lookStore.place.graphs',
  wave: 'lookStore.place.waves',
  meter: 'lookStore.place.meters',
};

/** "Every knob, with Plus": one line per kind, each language's own grammar. */
const TITLE: Record<TLookPackKind, TranslationKey> = {
  theme: 'lookStore.band.title',
  rack: 'lookStore.plusBand.title.rack',
  knob: 'lookStore.plusBand.title.knob',
  slider: 'lookStore.plusBand.title.slider',
  graph: 'lookStore.plusBand.title.graph',
  wave: 'lookStore.plusBand.title.wave',
  meter: 'lookStore.plusBand.title.meter',
};

/**
 * Whether a shelf opens on its Plus band: for somebody without Plus, once at
 * least one of its looks is in Plus today. Anybody else gets the shelf's
 * parade (`ShelfParade`).
 */
export const plusBandShows = (
  plusMember: boolean,
  looks: readonly ILookListing[],
  now: number,
): boolean => !plusMember && looks.some((look) => lookInPlus(look, now));

/**
 * Plus at the head of a kind's shelf, as Featured has it for window themes
 * (Ivan, 2026-12-16: "las perillas deben decir tambien hazte plus y todas
 * las cosas"): what the kind changes, that Plus holds every one of them, and
 * the Plus key, with three of the shelf's looks in Plus fanned beside the
 * words, each opening its page. Credits stay the quieter way, on each card
 * under the band.
 *
 * Only for somebody without Plus, and only once at least one of the shelf's
 * looks is in Plus today, so it never promises what Plus does not hold yet.
 * A member, an admin included, gets none: "if user is plus or admin dont
 * show then the other crap".
 */
export default function LooksPlusBand({
  kind,
  looks,
  onOpen,
}: {
  kind: TLookPackKind;
  looks: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const { plusMember } = useLookStore();
  const now = Date.now();
  if (!plusBandShows(plusMember, looks, now)) {
    return null;
  }
  const inPlus = looks.filter((look) => lookInPlus(look, now));
  // The ones Plus would bring first: a look kept for good is already theirs.
  const fanned = [
    ...inPlus.filter(({ owned }) => !owned),
    ...inPlus.filter(({ owned }) => owned),
  ].slice(0, FAN);
  const titleId = `plus-band-${kind}`;
  // A window theme's own words say what it dresses and that Plus has them all.
  const body =
    kind === 'theme'
      ? t('lookStore.band.body')
      : `${t(LOOK_WHAT[kind])} ${t('lookStore.plusBand.body')}`;
  return (
    <section
      className="themes-band themes-band--shelf"
      aria-labelledby={titleId}
    >
      <SaleFrom place="store-shelf">
        <LookPlusWords
          titleId={titleId}
          eyebrow={t('lookStore.plusBand.eyebrow', {
            kind: t(SHELF_NAME[kind]),
          })}
          title={t(TITLE[kind])}
          body={body}
          note={t('lookStore.plusBand.credits')}
        />
      </SaleFrom>
      <div className={`plus-fan plus-fan--${fanned.length}`}>
        {fanned.map((look) => (
          <button
            key={look.id}
            type="button"
            className={`plus-fan__card look-card--${look.kind}`}
            aria-label={t('lookStore.open', {
              name: lookPackName(look.names, locale),
            })}
            onClick={() => onOpen(look.id)}
          >
            <span className="look-card__thumb plus-fan__face">
              <LookCardFace look={look} />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
