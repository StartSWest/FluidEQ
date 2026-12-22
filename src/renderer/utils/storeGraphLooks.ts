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
import {
  getStoreLookEdits,
  subscribeStoreLookEdits,
  useStoreLookEdits,
  withStoreLookEdit,
} from './storeLookEdits';
import { getWindowLocale } from './windowLocale';

/**
 * The graph style packs this account has, as looks the graph draws
 * (`graphPack.ts`): each is read the way a look the member made is read
 * (`normalizeCustomLook`), so every setting is kept in its range and the
 * drawing is the app's own. They are worn and walked like the member's own
 * looks, and edited over the pack on this computer (`storeLookEdits.ts`),
 * but they are not theirs to delete, export or copy: a look the member makes
 * is a file they may share, and a pack is the Store's.
 *
 * A pack whose form this app does not draw is left out: it is a look for a
 * newer FluidEQ, and main keeps its file (`lookStore.ts`). So is one with a
 * drawing of its own, whose form is only what an older FluidEQ draws
 * (`drawnStyles.ts` has it).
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
  if (
    !recipe ||
    recipe.drawing ||
    !GRAPH_STYLES.some((style) => style === recipe.style)
  ) {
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

/** The packs' looks as they came, rebuilt only when the account's packs change. */
const looksOf = lookStoreOf();

/** The same, with the listener's edits laid over, rebuilt when either changes. */
const editedOf = () => {
  let base: readonly ICustomLook[] = [];
  let from = getStoreLookEdits();
  let looks: readonly ICustomLook[] = [];
  return (next: readonly ICustomLook[], edits = getStoreLookEdits()) => {
    if (next !== base || edits !== from) {
      base = next;
      from = edits;
      looks = next.map((look) => withStoreLookEdit(look, edits));
    }
    return looks;
  };
};

const shownOf = editedOf();

/** The graph style packs worn as looks, as they are drawn now. */
export const getStoreGraphLooks = (): readonly ICustomLook[] =>
  shownOf(looksOf(ownedLookPacks()));

export const getStoreGraphLook = (id: string): ICustomLook | undefined =>
  isStoreLookId(id)
    ? getStoreGraphLooks().find((look) => look.id === id)
    : undefined;

/** A pack's look as the pack has it, without the listener's edit. */
export const getOriginalStoreGraphLook = (
  id: string,
): ICustomLook | undefined =>
  isStoreLookId(id)
    ? looksOf(ownedLookPacks()).find((look) => look.id === id)
    : undefined;

/** Told when the account's packs change or a pack's look is edited. */
export const subscribeStoreGraphLooks = (listener: () => void) => {
  const stopPacks = watchLookStore(listener);
  const stopEdits = subscribeStoreLookEdits(listener);
  return () => {
    stopPacks();
    stopEdits();
  };
};

/** The same looks for a component, drawn again when the packs or edits change. */
export const useStoreGraphLooks = (): readonly ICustomLook[] => {
  const packs = looksOf(useLookStore().packs);
  const edits = useStoreLookEdits();
  return useMemo(
    () => packs.map((look) => withStoreLookEdit(look, edits)),
    [packs, edits],
  );
};

/** The member's own looks and the graph style packs they have, as one list. */
export const useWearableLooks = (): readonly ICustomLook[] => {
  const custom = useCustomLooks();
  const store = useStoreGraphLooks();
  return useMemo(() => [...custom, ...store], [custom, store]);
};
