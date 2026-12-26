/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { packChoice, packIdOf } from '../utils/controlPack';
import { drawnStyleOf } from '../utils/drawnStyles';
import {
  chooseGraphLook,
  getGraphLookId,
  takeOffStoreGraphLook,
} from '../utils/graphStyle';
import {
  getKnobDesign,
  setKnobDesign,
  takeOffKnobDesign,
} from '../utils/knobDesign';
import {
  getSliderHandle,
  setSliderHandle,
  takeOffSliderHandle,
} from '../utils/sliderHandle';
import { storeGraphLookOf, storeLookId } from '../utils/storeGraphLooks';
import { getWindowLocale } from '../utils/windowLocale';
import { ownedLookPack } from './lookStoreState';
import { wearInstrument, wornInstrumentId } from './wornInstruments';
import { wearRackSkin, wornRackSkin } from './wornLooks';

/**
 * TAKING A PIECE OFF A WINDOW THAT WEARS A THEME gives the theme's own back,
 * and taking that one off gives FluidEQ's (2026-12-24). A piece put on over a
 * theme had no way back to the theme's: its cross went to FluidEQ's own, the
 * theme's page only says the theme is worn, and one had to put another theme
 * on and return. With FluidEQ's own on, the same key brings the theme's.
 */
export type TWornPart = 'rack' | 'graph' | 'wave' | 'meter' | 'slider' | 'knob';

interface IPart {
  /** The theme brings one, drawn by this app. */
  isIn: (theme: ILookPack) => boolean;
  /** Whether the one of the pack `id` is on now. */
  isOn: (id: string) => boolean;
  putOn: (id: string) => void;
  /** FluidEQ's own, in its place. */
  takeOff: () => void;
}

const instrument = (name: 'wave' | 'meter'): IPart => ({
  isIn: (theme) => theme[name] !== undefined,
  isOn: (id) => wornInstrumentId(name) === id,
  putOn: (id) => wearInstrument(name, id),
  takeOff: () => wearInstrument(name, undefined),
});

const PARTS: Record<TWornPart, IPart> = {
  rack: {
    isIn: (theme) => theme.rack !== undefined,
    isOn: (id) => wornRackSkin() === id,
    putOn: wearRackSkin,
    takeOff: () => wearRackSkin(undefined),
  },
  graph: {
    isIn: (theme) =>
      storeGraphLookOf(theme, getWindowLocale()) !== undefined ||
      drawnStyleOf(theme, getWindowLocale()) !== undefined,
    isOn: (id) => getGraphLookId() === storeLookId(id),
    putOn: (id) => chooseGraphLook(storeLookId(id)),
    takeOff: takeOffStoreGraphLook,
  },
  wave: instrument('wave'),
  meter: instrument('meter'),
  slider: {
    isIn: (theme) => theme.controls?.slider !== undefined,
    isOn: (id) => packIdOf(getSliderHandle()) === id,
    putOn: (id) => setSliderHandle(packChoice(id)),
    takeOff: takeOffSliderHandle,
  },
  knob: {
    isIn: (theme) => theme.controls?.knob !== undefined,
    isOn: (id) => packIdOf(getKnobDesign()) === id,
    putOn: (id) => setKnobDesign(packChoice(id)),
    takeOff: takeOffKnobDesign,
  },
};

/** The worn theme `id`, when it brings that piece itself. */
export const themeBringing = (
  part: TWornPart,
  id: string | undefined,
): ILookPack | undefined => {
  const theme = ownedLookPack(id);
  return theme?.theme && PARTS[part].isIn(theme) ? theme : undefined;
};

/** Takes off what is worn there: the worn theme's own comes back, or, off already, FluidEQ's. */
export const takeOffPiece = (part: TWornPart, themeId: string | undefined) => {
  const theme = themeBringing(part, themeId);
  if (theme && !PARTS[part].isOn(theme.id)) {
    PARTS[part].putOn(theme.id);
  } else {
    PARTS[part].takeOff();
  }
};
