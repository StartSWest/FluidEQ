/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LocaleCode, TranslationKey } from 'common/i18n';
import type { IGalleryScene } from 'common/plusGallery';
import { packIdOfLook, resolveSceneName } from 'common/scenePacks';
import { lookItem, sceneItem, type TStoreItem } from 'common/storeSteps';
import { lookPackName } from '../../common/lookPack';
import {
  lookInPlus,
  lookIsOut,
  type ILookListing,
} from '../../common/lookStore';
import { isThemePieceKind, themesOfPiece } from '../../common/themePieces';
import { useAccount } from '../account/accountStore';
import { useGalleryList } from '../plus/galleryStore';
import { OPENING_SORT } from '../plus/plusNavigation';
import { kindKeyOf, LOOK_WHAT, lookWhat } from '../store/LookParts';
import { openLookStore, useLookStore } from '../store/lookStoreState';
import { useTranslation } from '../utils/I18nContext';
import { sameDressItem, type TDressItem, type TDressShelf } from './dressView';
import SHIPPED_LOOKS, { type IShippedLook } from './shippedLooks';
import type { TDressKind } from './wornPlaces';

/** One look or scene, as the shelves and the large view show it. */
export interface IDressSubject {
  item: TDressItem;
  /** A piece is called as its theme is: its kind is said beside it. */
  name: string;
  kind: TDressKind;
  kindKey: TranslationKey;
  /** What it changes in the window. */
  what: TranslationKey;
  /** As the Store's counts and a sale's origin name it. */
  store: TStoreItem;
  /** The Store's own listing of it, once it has answered. */
  look?: ILookListing;
  scene?: IGalleryScene;
  /** The picture of it that comes with the app. */
  shipped?: IShippedLook;
}

export interface IDressLooks {
  shelves: Readonly<Record<TDressShelf, readonly IDressSubject[]>>;
  /** All of them come with the app: the Store has said nothing of them. */
  isShipped: boolean;
  /** The Store has said what it has, or that it cannot be reached. */
  isKnown: boolean;
  hasFailed: boolean;
}

export const DRESS_SHELVES: readonly TDressShelf[] = [
  'theme',
  'graph',
  'knob',
  'slider',
  'wave',
  'meter',
  'rack',
];

export const shelfOfKind = (kind: TDressKind): TDressShelf =>
  kind === 'scene' ? 'graph' : kind;

/**
 * What the default theme wears already, sold as looks of their own: nothing new
 * to anybody (Ivan, 2026-12-21, shown the Chronograph knob: "trata de poner
 * otras cosas"). In the Store as ever; only not offered here.
 */
const ALREADY_WORN: ReadonlySet<string> = new Set(['knob-chrono', 'meter-vu']);

const kindKey = (kind: TDressKind): TranslationKey =>
  kind === 'scene' ? 'lookStore.kind.scene' : kindKeyOf(kind);

const shippedSubject = (
  shipped: IShippedLook,
  locale: LocaleCode,
): IDressSubject => ({
  item: shipped.item,
  name: lookPackName(shipped.names, locale),
  kind: shipped.kind,
  kindKey: kindKey(shipped.kind),
  what: shipped.kind === 'scene' ? 'dress.what.scene' : LOOK_WHAT[shipped.kind],
  store:
    shipped.item.kind === 'look'
      ? lookItem(shipped.item.id)
      : `scene:${packIdOfLook(shipped.item.lookId)}`,
  shipped,
});

const placeOf = (item: TDressItem): number =>
  SHIPPED_LOOKS.findIndex((each) => sameDressItem(each.item, item));

const shelved = (
  subjects: readonly IDressSubject[],
): IDressLooks['shelves'] => {
  const on = (shelf: TDressShelf) =>
    subjects.filter(({ kind }) => shelfOfKind(kind) === shelf);
  return {
    theme: on('theme'),
    graph: on('graph'),
    knob: on('knob'),
    slider: on('slider'),
    wave: on('wave'),
    meter: on('meter'),
    rack: on('rack'),
  };
};

/**
 * What Plus brings today: on sale, out, and in Plus already. Never one that
 * joins later, which the week could not put on, and never the look FluidEQ
 * comes with, which is everybody's.
 */
const isOffered = (look: ILookListing, now: number): boolean =>
  look.onSale &&
  !look.isDefault &&
  !ALREADY_WORN.has(look.id) &&
  lookIsOut(look, now) &&
  lookInPlus(look, now);

const listedLooks = (
  listing: readonly ILookListing[],
  locale: LocaleCode,
  now: number,
): IDressSubject[] => {
  const themes = listing.filter(({ kind }) => kind === 'theme');
  return listing.flatMap((look): IDressSubject[] => {
    if (look.kind === 'newer' || !isOffered(look, now)) {
      return [];
    }
    const [theme] = isThemePieceKind(look.kind)
      ? themesOfPiece(look.id, look.kind, themes)
      : [];
    const item: TDressItem = { kind: 'look', id: look.id };
    const shipped = SHIPPED_LOOKS[placeOf(item)];
    return [
      {
        item,
        name: lookPackName((theme ?? look).names, locale),
        kind: look.kind,
        kindKey: kindKey(look.kind),
        what: lookWhat(look.kind, look.previews),
        store: lookItem(look.id),
        look,
        ...(shipped ? { shipped } : {}),
      },
    ];
  });
};

const listedScenes = (
  scenes: readonly IGalleryScene[],
  locale: LocaleCode,
): IDressSubject[] =>
  scenes.map((scene) => {
    const item: TDressItem = { kind: 'scene', lookId: scene.lookId };
    const shipped = SHIPPED_LOOKS[placeOf(item)];
    return {
      item,
      name: resolveSceneName(scene, locale),
      kind: 'scene',
      kindKey: kindKey('scene'),
      what: 'dress.what.scene',
      store: sceneItem(scene),
      scene,
      ...(shipped ? { shipped } : {}),
    };
  });

/** A graph style, then a scene, then the next style: they share a shelf. */
const inTurns = <T,>(ones: readonly T[], others: readonly T[]): T[] =>
  Array.from({ length: Math.max(ones.length, others.length) }, (_, at) => [
    ...ones.slice(at, at + 1),
    ...others.slice(at, at + 1),
  ]).flat();

/** The ones that come with the app lead, as they lead with no account. */
const shippedFirst = (subjects: readonly IDressSubject[]): IDressSubject[] => {
  const place = ({ item }: IDressSubject) => {
    const at = placeOf(item);
    return at < 0 ? SHIPPED_LOOKS.length : at;
  };
  return [...subjects].sort((one, other) => place(one) - place(other));
};

type TDraw = (looks: IDressLooks) => ReactNode;

/** The looks that come with the app, and nobody asked for a thing. */
function ShippedLooks({ children }: { children: TDraw }) {
  const { locale } = useTranslation();
  const looks = useMemo(
    (): IDressLooks => ({
      shelves: shelved(
        SHIPPED_LOOKS.map((each) => shippedSubject(each, locale)),
      ),
      isShipped: true,
      isKnown: true,
      hasFailed: false,
    }),
    [locale],
  );
  return children(looks);
}

/** The Store's own, with the ones that come with the app standing in till then. */
function StoreLooks({ children }: { children: TDraw }) {
  const { locale } = useTranslation();
  const { known, listing } = useLookStore();
  const {
    list: { scenes },
  } = useGalleryList({ sort: OPENING_SORT });
  // One moment for every shelf: a look joining Plus in between is not half here.
  const [now] = useState(() => Date.now());
  // Asked again as the panel opens, as the Store's own shelves do.
  useEffect(() => {
    openLookStore();
  }, []);
  const looks = useMemo((): IDressLooks => {
    const listed = listedLooks(listing, locale, now);
    const isShipped = listed.length === 0;
    const graphs = listed.filter(({ kind }) => kind === 'graph');
    return {
      shelves: shelved(
        isShipped
          ? SHIPPED_LOOKS.map((each) => shippedSubject(each, locale))
          : shippedFirst([
              ...listed.filter(({ kind }) => kind !== 'graph'),
              ...inTurns(graphs, listedScenes(scenes, locale)),
            ]),
      ),
      isShipped,
      isKnown: known,
      hasFailed: known && isShipped,
    };
  }, [known, listing, scenes, locale, now]);
  return children(looks);
}

/**
 * The looks the panel and its large view show. With nobody signed in nothing
 * of the Store is as much as mounted, so nothing can be asked of it: they are
 * two components, and not one with a question in it (Ivan, 2026-12-26: "I dont
 * want them to access server without an account").
 */
export default function DressLooks({ children }: { children: TDraw }) {
  const isSignedIn = useAccount().status === 'signed-in';
  return isSignedIn ? (
    <StoreLooks>{children}</StoreLooks>
  ) : (
    <ShippedLooks>{children}</ShippedLooks>
  );
}

/** The one asked for, or the first theme there is. */
export const subjectOf = (
  { shelves }: IDressLooks,
  item: TDressItem | undefined,
): IDressSubject | undefined =>
  (item &&
    DRESS_SHELVES.flatMap((shelf) => shelves[shelf]).find((each) =>
      sameDressItem(each.item, item),
    )) ??
  shelves.theme[0];
