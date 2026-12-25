/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { IMeterRecipe, IWaveRecipe } from '../../common/instrumentPack';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import { keepArtImagesOf } from './artImages';
import { ownedLookPack, watchLookStore } from './lookStoreState';

/**
 * WHICH WAVE AND WHICH METER THE WINDOW WEARS (Ivan, 2026-12-14: "put the
 * meter and top wave in the store"). Each is a pack's id: a wave or meter
 * pack, or a window theme that brings one (`instrumentPack.ts`). Drawn only
 * while the account has the pack and its signed file is on the computer
 * (`lookStoreState.ts`); the moment it does not, the instrument draws its own
 * style in the window's colours again, as for somebody signed out, and the
 * id is kept, so the look comes back with the account.
 *
 * The drawers read the recipe on every frame through `wornWave` and
 * `wornMeter`, plain reads of a value held here, never a request.
 */

export type TInstrument = 'wave' | 'meter';

const KEYS: Record<TInstrument, string> = {
  wave: 'fluideq.wornWave',
  meter: 'fluideq.wornMeter',
};

const worn: Record<TInstrument, string | undefined> = {
  wave: readStored(KEYS.wave) ?? undefined,
  meter: readStored(KEYS.meter) ?? undefined,
};

/** A worn instrument as the drawers take it: its recipe and its pack's names. */
export interface IWornInstrument<T> {
  recipe: T;
  names: Record<string, string>;
  /** Its pack's pictures, for a recipe that brings its own drawing (`art`). */
  pictures: Record<string, string>;
  /** Its pack and version, which name its decoded pictures (`artImages.ts`). */
  pack: string;
}

interface IPackSource {
  id: string;
  version: number;
  names: Record<string, string>;
  pictures: Record<string, string>;
}

let waveRecipe: IWornInstrument<IWaveRecipe> | undefined;
let meterRecipe: IWornInstrument<IMeterRecipe> | undefined;
const listeners = new Set<() => void>();

/** `held` while it still wears `recipe`, so a snapshot of it holds still. */
const kept = <T>(
  held: IWornInstrument<T> | undefined,
  recipe: T | undefined,
  source: IPackSource | undefined,
): IWornInstrument<T> | undefined => {
  if (recipe === undefined || source === undefined) {
    return undefined;
  }
  return held?.recipe === recipe
    ? held
    : {
        recipe,
        names: source.names,
        pictures: source.pictures,
        pack: `${source.id}@${source.version}`,
      };
};

/** The recipes as the account's packs give them now. */
const settle = () => {
  const wave = ownedLookPack(worn.wave);
  const meter = ownedLookPack(worn.meter);
  waveRecipe = kept(waveRecipe, wave?.wave, wave);
  meterRecipe = kept(meterRecipe, meter?.meter, meter);
  keepArtImagesOf(
    [waveRecipe?.pack, meterRecipe?.pack].filter(
      (pack): pack is string => pack !== undefined,
    ),
  );
};

const announce = () => {
  settle();
  listeners.forEach((listener) => listener());
};

watchLookStore(announce);
settle();

/** The worn wave's recipe while it can be drawn, else none: the wave's own style. */
export const wornWave = (): IWornInstrument<IWaveRecipe> | undefined =>
  waveRecipe;

/** The worn meter's recipe while it can be drawn, else none: the meter's own style. */
export const wornMeter = (): IWornInstrument<IMeterRecipe> | undefined =>
  meterRecipe;

/** The wave or meter chosen now, by pack id (drawn or not), outside React. */
export const wornInstrumentId = (instrument: TInstrument) => worn[instrument];

/** Wears the pack `id`'s wave or meter, or the instrument's own look with none. */
export const wearInstrument = (
  instrument: TInstrument,
  id: string | undefined,
) => {
  if (worn[instrument] === id) {
    return;
  }
  worn[instrument] = id;
  if (id === undefined) {
    removeStored(KEYS[instrument]);
  } else {
    writeStored(KEYS[instrument], id);
  }
  announce();
};

/**
 * Takes the pack `id`'s wave or meter off if it is the one worn: a theme
 * taken off removes what it put on, and leaves a wave or meter chosen since.
 */
export const takeOffInstrumentWhereWorn = (
  instrument: TInstrument,
  id: string,
) => {
  if (worn[instrument] === id) {
    wearInstrument(instrument, undefined);
  }
};

/** Told each time either changes, or stops or starts being the account's. */
export const watchWornInstruments = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

let snapshot = { wave: worn.wave, meter: worn.meter };
const read = () => {
  if (snapshot.wave !== worn.wave || snapshot.meter !== worn.meter) {
    snapshot = { wave: worn.wave, meter: worn.meter };
  }
  return snapshot;
};

/** The wave and meter worn now, by pack id (drawn or not). */
export const useWornInstruments = () =>
  useSyncExternalStore(watchWornInstruments, read, read);

let recipes = { wave: waveRecipe, meter: meterRecipe };
const recipesSnapshot = () => {
  if (recipes.wave !== waveRecipe || recipes.meter !== meterRecipe) {
    recipes = { wave: waveRecipe, meter: meterRecipe };
  }
  return recipes;
};

/** Re-renders when what the drawers wear changes, worn or owned. */
export const useWornInstrumentRecipes = () =>
  useSyncExternalStore(watchWornInstruments, recipesSnapshot, recipesSnapshot);
