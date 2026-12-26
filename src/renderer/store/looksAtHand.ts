/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { packIdOf } from '../utils/controlPack';
import { getGraphLookId } from '../utils/graphStyle';
import { knobDesignsChosen } from '../utils/knobDesign';
import { sliderHandlesChosen } from '../utils/sliderHandle';
import { STORE_LOOK_PREFIX, isStoreLookId } from '../utils/storeGraphLooks';
import {
  bringKeptLooks,
  learnBundledLooks,
  learnDefaultTheme,
} from './lookStoreState';
import { wornInstrumentId } from './wornInstruments';
import { wornRackSkin, wornWindowTheme } from './wornLooks';

/** The Store packs this window was left wearing, in both of its modes. */
const wornPackIds = (): string[] => {
  const graph = getGraphLookId();
  const worn = [
    wornWindowTheme(),
    wornRackSkin(),
    isStoreLookId(graph) ? graph.slice(STORE_LOOK_PREFIX.length) : undefined,
    wornInstrumentId('wave'),
    wornInstrumentId('meter'),
    ...Object.values(sliderHandlesChosen()).map(packIdOf),
    ...Object.values(knobDesignsChosen()).map(packIdOf),
  ];
  return [...new Set(worn.filter((id): id is string => id !== undefined))];
};

/**
 * Settled when the window has every look it opens in, or knows it has not:
 * the default theme and those it was left wearing, all from this computer.
 * The first render waits for it (`index.tsx`), as it waits for its language.
 */
const looksAtHand = async (): Promise<void> => {
  await Promise.all([
    learnBundledLooks(),
    learnDefaultTheme(),
    bringKeptLooks(wornPackIds()),
  ]);
};

export default looksAtHand;
