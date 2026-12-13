/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type {
  IKnobRecipe,
  IPowerRecipe,
  ISliderRecipe,
} from '../../common/controlsPack';
import { LOOK_PACK_ID, type ILookPack } from '../../common/lookPack';
import { ownedLookPack } from '../store/lookStoreState';

/**
 * A KNOB OR A HANDLE FROM THE STORE, AS THE WINDOW CHOOSES ONE. The app's
 * own looks are named (`classic`, `round`, `rect`); a pack's is `pack:` and
 * its id, kept in the window's storage like any choice. It is worn only
 * while the account has the pack and its file reads (`lookStoreState.ts`),
 * and the app's own look stands in its place otherwise: signed out, on
 * another account, or before the Store has answered.
 */
export type TPackChoice = `pack:${string}`;

const PREFIX = 'pack:';

export const packChoice = (id: string): TPackChoice => `pack:${id}`;

/** The pack's id in a choice, or undefined for one of the app's own. */
export const packIdOf = (choice: string): string | undefined => {
  if (!choice.startsWith(PREFIX)) {
    return undefined;
  }
  const id = choice.slice(PREFIX.length);
  return LOOK_PACK_ID.test(id) ? id : undefined;
};

export const isPackChoice = (value: string): value is TPackChoice =>
  packIdOf(value) !== undefined;

/** A worn pack and the part of it a place draws. */
export interface IWornPart<T> {
  pack: ILookPack;
  part: T;
}

/** The knob a choice names, if the account has its pack. */
export const ownedKnob = (
  choice: string,
): IWornPart<IKnobRecipe> | undefined => {
  const pack = ownedLookPack(packIdOf(choice));
  const part = pack?.controls?.knob;
  return pack && part ? { pack, part } : undefined;
};

/** The power key that comes with the knob a choice names, if it brings one. */
export const ownedPower = (
  choice: string,
): IWornPart<IPowerRecipe> | undefined => {
  const pack = ownedLookPack(packIdOf(choice));
  const part = pack?.controls?.power;
  return pack && part ? { pack, part } : undefined;
};

/** The handle a choice names, if the account has its pack. */
export const ownedSlider = (
  choice: string,
): IWornPart<ISliderRecipe> | undefined => {
  const pack = ownedLookPack(packIdOf(choice));
  const part = pack?.controls?.slider;
  return pack && part ? { pack, part } : undefined;
};

/** What the root and the stylesheets call a pack's handle: never a name of the app's own. */
export const capNameOf = (id: string) => `pk-${id}`;
