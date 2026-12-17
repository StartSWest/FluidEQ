/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n/en';
import { lookPackName, type TLookPackKind } from '../../common/lookPack';
import { lookIsComing, type ILookListing } from '../../common/lookStore';
import { useTranslation } from '../utils/I18nContext';
import { useLightWindow } from '../utils/windowSide';
import { LOOK_WHAT } from './LookParts';
import lookFlowItem from './lookFlowItem';
import ParadeBand from './ParadeBand';

/** How many of the shelf's newest the parade holds. */
const PARADE = 8;

/** "The newest knobs": one line per kind, each language's own grammar. */
const TITLE: Record<TLookPackKind, TranslationKey> = {
  theme: 'lookStore.shelfParade.title.theme',
  rack: 'lookStore.shelfParade.title.rack',
  knob: 'lookStore.shelfParade.title.knob',
  slider: 'lookStore.shelfParade.title.slider',
  graph: 'lookStore.shelfParade.title.graph',
  wave: 'lookStore.shelfParade.title.wave',
  meter: 'lookStore.shelfParade.title.meter',
};

/**
 * The head of a kind's shelf for whoever the Plus band is not for (Ivan,
 * 2026-12-17: "show me destacados on each page we have nice one for featured
 * but I saw ones for knobs that I liked"): the shelf's newest looks on sale
 * as Featured's parade shows them, with what the kind changes, and no key:
 * the shelf's cards are right under it. A look still to come is left to its
 * own row on Featured, as there.
 *
 * Nothing until the shelf has two to show: a flow of one is a card alone.
 */
export default function ShelfParade({
  kind,
  looks,
  onOpen,
}: {
  kind: TLookPackKind;
  /** The shelf's looks, newest first, as the listing gives them. */
  looks: ILookListing[];
  onOpen: (id: string) => void;
}) {
  const { t, locale } = useTranslation();
  const side = useLightWindow() ? 'light' : 'dark';
  const now = Date.now();
  const newest = looks
    .filter((look) => look.onSale && !lookIsComing(look, now))
    .slice(0, PARADE);
  if (newest.length < 2) {
    return null;
  }
  return (
    <ParadeBand
      titleId={`shelf-parade-${kind}`}
      title={t(TITLE[kind])}
      body={t(LOOK_WHAT[kind])}
      items={newest.map((look) =>
        lookFlowItem(look, lookPackName(look.names, locale), side),
      )}
      onOpen={onOpen}
    />
  );
}
