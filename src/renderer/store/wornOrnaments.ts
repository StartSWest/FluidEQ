/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { ILookPack } from '../../common/lookPack';
import {
  isDialogOrnament,
  isGraphOrnament,
  isOutsideOrnament,
  type IOrnament,
  type IPetAccessory,
} from '../../common/lookPackOrnaments';
import { takePackPictures } from './packPictureUrls';

/**
 * What the worn theme hangs on the window, on its dialogs and on the pet,
 * for the parts that draw them (`WindowOrnaments`, `GraphOrnaments`, `DialogOrnaments`,
 * `PetCanvas`): there while the account has the theme, and gone with it, as
 * its frame is (`wornFrame.ts`).
 */

/** An ornament with its pictures' addresses in place of their names. */
export interface IDrawnOrnament extends IOrnament {
  key: string;
  url: string;
  lightUrls: string[];
}

export interface IPetWear extends IPetAccessory {
  image: HTMLImageElement;
}

/** What main draws outside the window: the ornaments and their pictures' data. */
export interface IOutsideWear {
  ornaments: IOrnament[];
  pictures: Record<string, string>;
}

interface IWornOrnaments {
  outside: IOutsideWear;
  window: IDrawnOrnament[];
  graph: IDrawnOrnament[];
  dialog: IDrawnOrnament[];
  pet: IPetWear | undefined;
}

const NONE: IWornOrnaments = {
  outside: { ornaments: [], pictures: {} },
  window: [],
  graph: [],
  dialog: [],
  pet: undefined,
};

let worn = NONE;
let drawn: string | undefined;
let release: (() => void) | undefined;
const listeners = new Set<() => void>();

const show = (next: IWornOrnaments) => {
  worn = next;
  listeners.forEach((listener) => listener());
};

const withAddresses = (
  ornaments: readonly IOrnament[],
  urls: Record<string, string>,
): IDrawnOrnament[] =>
  ornaments.map((ornament, index) => ({
    ...ornament,
    key: `${ornament.place}-${index}`,
    url: urls[ornament.picture],
    lightUrls: (ornament.lights ?? []).map((name) => urls[name]),
  }));

const outsideWear = (
  pack: ILookPack,
  ornaments: readonly IOrnament[],
): IOutsideWear => {
  const outside = ornaments.filter(isOutsideOrnament);
  const names = outside.flatMap(({ picture, lights = [] }) => [
    picture,
    ...lights,
  ]);
  return {
    ornaments: outside,
    pictures: Object.fromEntries(
      names.map((name) => [name, pack.pictures[name]]),
    ),
  };
};

export default function drawThemeOrnaments(pack: ILookPack | undefined) {
  const { ornaments = [], pet } = pack?.theme ?? {};
  const next =
    pack && (ornaments.length > 0 || pet)
      ? `${pack.id}@${pack.version}`
      : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const releaseLast = release;
  release = undefined;
  if (!pack || next === undefined) {
    show(NONE);
    releaseLast?.();
    return;
  }
  const pictures = takePackPictures(pack);
  release = pictures.release;
  const placed = withAddresses(ornaments, pictures.urls);
  show({
    outside: outsideWear(pack, ornaments),
    window: placed.filter(
      (ornament) =>
        !isDialogOrnament(ornament) &&
        !isOutsideOrnament(ornament) &&
        !isGraphOrnament(ornament),
    ),
    graph: placed.filter(isGraphOrnament),
    // No lights over what is read and answered (Ivan, 2026-12-25: off every
    // window, "los lights feos esos"); snow and a garland stay where they are.
    dialog: placed.filter(
      (ornament) =>
        isDialogOrnament(ornament) && ornament.lightUrls.length === 0,
    ),
    pet: undefined,
  });
  releaseLast?.();
  if (!pet) {
    return;
  }
  // The pet is painted on a canvas, which needs the picture decoded: she is
  // bare until it is, and a theme put on meanwhile has the last word.
  const image = new Image();
  image.src = pictures.urls[pet.accessory.picture];
  image
    .decode()
    .then(() => {
      if (drawn === next) {
        show({ ...worn, pet: { ...pet.accessory, image } });
      }
      return undefined;
    })
    .catch((error: unknown) => {
      // eslint-disable-next-line no-console -- a pack's own picture failed: its maker has to be able to see which
      console.error(
        `FluidEQ: ${next} brings a picture for the pet that cannot be read`,
        error,
      );
    });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useOutsideOrnaments = () =>
  useSyncExternalStore(subscribe, () => worn.outside);
export const useWindowOrnaments = () =>
  useSyncExternalStore(subscribe, () => worn.window);
export const useGraphOrnaments = () =>
  useSyncExternalStore(subscribe, () => worn.graph);
export const useDialogOrnaments = () =>
  useSyncExternalStore(subscribe, () => worn.dialog);
export const usePetWear = () => useSyncExternalStore(subscribe, () => worn.pet);
