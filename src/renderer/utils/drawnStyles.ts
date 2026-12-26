/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IResolvedLook } from 'common/customLooks';
import { lookPackName, type ILookPack } from 'common/lookPack';
import {
  normalizeScenePack,
  SCENE_PACK_SCHEMA,
  type IScenePack,
} from 'common/scenePacks';
import type { ILookThumbnailRef } from '../graph/lookThumbnails';
import { ownedLookPacks, watchLookStore } from '../store/lookStoreState';
import { isStoreLookId, storeLookId } from './storeGraphLooks';
import { getWindowLocale } from './windowLocale';

/**
 * The graph styles this account has that bring a drawing of their own
 * (`common/graphDrawing.ts`), sold alone or worn with a window theme: each as
 * the scene the engine plays for it. Worn and walked as every other graph
 * style is, under the pack's own look id, and drawn where the graph draws its
 * wave (`GraphTrace`).
 */
export interface IDrawnStyle {
  /** `store-look:<pack>`, as a style on one of the app's forms has. */
  lookId: string;
  name: string;
  pack: IScenePack;
}

/**
 * A look shown as a picture of itself instead of the graph's own: one of the
 * app's forms, or a style with its drawing. Help's graph takes either, so
 * nobody who shows a theme or a style there draws it a second way.
 */
export type TLookPicture = IResolvedLook | IDrawnStyle;

export const isDrawnPicture = (picture: TLookPicture): picture is IDrawnStyle =>
  'pack' in picture;

/** A pack's drawing as a scene pack, or undefined where it has none that plays. */
export const drawnStyleOf = (
  pack: ILookPack,
  locale: string,
): IDrawnStyle | undefined => {
  const drawing = pack.graph?.drawing;
  if (!drawing) {
    return undefined;
  }
  // Through the scene reader, so every setting is one the engine and the
  // menu know how to hold. `graph` is what the kind promises: each frequency
  // over its own line of the grid.
  const scene = normalizeScenePack({
    schema: SCENE_PACK_SCHEMA,
    id: pack.id,
    version: pack.version,
    names: pack.names,
    graph: true,
    ...drawing,
  });
  return scene
    ? {
        lookId: storeLookId(pack.id),
        name: lookPackName(pack.names, locale) || pack.id,
        // Its small picture in the menus is painted in its own colours: a
        // drawing declares none, and every style's was the same green.
        pack: {
          ...scene,
          swatch: [...(scene.palettes?.[0]?.stops ?? scene.swatch)],
        },
      }
    : undefined;
};

/** How to picture one, as a scene is pictured (`lookThumbnails.ts`). */
export const drawnStyleThumbnail = (style: IDrawnStyle): ILookThumbnailRef => ({
  lookId: style.lookId,
  version: String(style.pack.version),
  load: () => Promise.resolve(style.pack),
});

let packs: readonly ILookPack[] = [];
let styles: readonly IDrawnStyle[] = [];
/** Set aside this session: the engine could not draw them here. */
let refused: ReadonlySet<string> = new Set();
const refusalListeners = new Set<() => void>();

/** One stable list until the account's packs change. */
export const getDrawnStyles = (): readonly IDrawnStyle[] => {
  const owned = ownedLookPacks();
  if (owned !== packs) {
    packs = owned;
    const locale = getWindowLocale();
    styles = owned.flatMap((pack) => {
      const style = drawnStyleOf(pack, locale);
      return style ? [style] : [];
    });
  }
  return styles;
};

/**
 * Each drawing once. A window theme brings the graph style that is also sold
 * alone, so an account with both had every picture twice in the picker and the
 * arrows stopped on it twice. The one that is on stays, whichever of the two it
 * is, so the picker marks it and the arrows know where they stand.
 */
export const onePerDrawing = (
  drawn: readonly IDrawnStyle[],
  selectedId: string,
): readonly IDrawnStyle[] => {
  const shown = new Map<string, IDrawnStyle>();
  drawn.forEach((style) => {
    const { source } = style.pack;
    if (!shown.has(source) || style.lookId === selectedId) {
      shown.set(source, style);
    }
  });
  return [...shown.values()];
};

export const getDrawnStyle = (lookId: string): IDrawnStyle | undefined =>
  isStoreLookId(lookId)
    ? getDrawnStyles().find((style) => style.lookId === lookId)
    : undefined;

const setRefused = (next: ReadonlySet<string>) => {
  refused = next;
  refusalListeners.forEach((listener) => listener());
};

/** The engine could not draw it: the graph says so in its place until Try again. */
export const refuseDrawnStyle = (lookId: string) => {
  if (!refused.has(lookId)) {
    setRefused(new Set([...refused, lookId]));
  }
};

export const allowDrawnStyle = (lookId: string) => {
  if (refused.has(lookId)) {
    setRefused(new Set([...refused].filter((id) => id !== lookId)));
  }
};

export const subscribeDrawnStyles = (listener: () => void) => {
  const stopPacks = watchLookStore(listener);
  refusalListeners.add(listener);
  return () => {
    stopPacks();
    refusalListeners.delete(listener);
  };
};

const NONE: readonly IDrawnStyle[] = [];

export const useDrawnStyles = (): readonly IDrawnStyle[] =>
  useSyncExternalStore(subscribeDrawnStyles, getDrawnStyles, () => NONE);

/** Whether the one style is set aside, for whoever shows why. */
export const useIsDrawnStyleRefused = (lookId: string | undefined): boolean =>
  useSyncExternalStore(
    subscribeDrawnStyles,
    () => lookId !== undefined && refused.has(lookId),
    () => false,
  );
