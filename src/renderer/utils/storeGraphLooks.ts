/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import {
  CUSTOM_LOOK_PREFIX,
  normalizeCustomLook,
  type ICustomLook,
} from 'common/customLooks';
import { GRAPH_STYLES } from 'common/graphStyles';
import { lookPackName, type ILookPack } from 'common/lookPack';
import {
  ownedLookPacks,
  useLookStore,
  watchLookStore,
} from '../store/lookStoreState';
import { useCustomLooks } from './customLooks';
import { getWindowLocale } from './windowLocale';

/**
 * The graph style packs this account has, as looks the graph draws
 * (`graphPack.ts`): each is read the way a look the member made is read
 * (`normalizeCustomLook`), so every setting is kept in its range and the
 * drawing is the app's own. They are worn and walked like the member's own
 * looks, but they are not theirs to edit, delete or export: a look the
 * member makes is a file they may share, and a pack is the Store's.
 *
 * A pack whose form this app does not draw is left out: it is a look for a
 * newer FluidEQ, and main keeps its file (`lookStore.ts`).
 */

export const STORE_LOOK_PREFIX = 'store-look:';

export const storeLookId = (packId: string) => `${STORE_LOOK_PREFIX}${packId}`;

export const isStoreLookId = (id: string) => id.startsWith(STORE_LOOK_PREFIX);

/** A graph style pack as a look, or undefined for one this app cannot draw. */
export const storeGraphLookOf = (
  pack: ILookPack,
  locale: string,
): ICustomLook | undefined => {
  const recipe = pack.graph;
  if (!recipe || !GRAPH_STYLES.some((style) => style === recipe.style)) {
    return undefined;
  }
  const picture =
    recipe.picture === undefined ? undefined : pack.pictures[recipe.picture];
  // Read under a member's look id, which the reader asks for, then named as
  // the Store's: the id is all that tells the two apart.
  const look = normalizeCustomLook({
    id: `${CUSTOM_LOOK_PREFIX}store`,
    name: lookPackName(pack.names, locale) || pack.id,
    style: recipe.style,
    palette: recipe.palette,
    tuning: {
      ...recipe.tuning,
      ...(picture
        ? { texture: 'image', textureImage: picture, textureFit: 'cover' }
        : {}),
    },
    colours: recipe.stops.map((stop) => stop.colour),
    stops: recipe.stops,
  });
  return look ? { ...look, id: storeLookId(pack.id) } : undefined;
};

const lookStoreOf = () => {
  let packs: readonly ILookPack[] = [];
  let looks: readonly ICustomLook[] = [];
  return (owned: readonly ILookPack[]) => {
    if (owned !== packs) {
      packs = owned;
      const locale = getWindowLocale();
      looks = owned.flatMap((pack) => {
        const look = storeGraphLookOf(pack, locale);
        return look ? [look] : [];
      });
    }
    return looks;
  };
};

/** The looks, rebuilt only when the account's packs change. */
const looksOf = lookStoreOf();

/** The graph style packs worn as looks, as they stand now. */
export const getStoreGraphLooks = (): readonly ICustomLook[] =>
  looksOf(ownedLookPacks());

export const getStoreGraphLook = (id: string): ICustomLook | undefined =>
  isStoreLookId(id)
    ? getStoreGraphLooks().find((look) => look.id === id)
    : undefined;

/** Told when the account's packs change; the look store is the source. */
export const subscribeStoreGraphLooks = (listener: () => void) =>
  watchLookStore(listener);

/** The same looks for a component, drawn again when the packs change. */
export const useStoreGraphLooks = (): readonly ICustomLook[] =>
  looksOf(useLookStore().packs);

/** The member's own looks and the graph style packs they have, as one list. */
export const useWearableLooks = (): readonly ICustomLook[] => {
  const custom = useCustomLooks();
  const store = useStoreGraphLooks();
  return useMemo(() => [...custom, ...store], [custom, store]);
};
