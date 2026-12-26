/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import { wearDevicesOf } from '../device/deviceSource';
import { ownedKnob, ownedSlider } from '../utils/controlPack';
import { getAppKnobDesign, watchKnobDesign } from '../utils/knobDesign';
import { getSliderHandle, watchSliderHandle } from '../utils/sliderHandle';
import { ownedLookPack } from './lookStoreState';
import { watchWornInstruments, wornInstrumentId } from './wornInstruments';

/**
 * A PLACE WEARS THE DRAWING OF THE LOOK ITS CONTROL WAS CHOSEN FROM, and its
 * recipe where that look has no drawing. A theme puts its own controls on, so
 * its drawings come with them, and each leaves with its control: asked of the
 * theme, they stood over every slider and wave chosen after it, and a slider
 * or a wave bought alone had none (Ivan, 2026-12-24: "all those amazing knobs,
 * sliders, and everything" in the Store, a piece at a time).
 *
 * What the theme draws of the window itself is not a control's, and stays the
 * theme's (`wornLooks.ts`).
 */

/** The bands in the hand: the EQ page's, the compact player's, the graph's. */
const slidersPack = () => ownedSlider(getSliderHandle())?.pack;

const wavePack = () => {
  const pack = ownedLookPack(wornInstrumentId('wave'));
  return pack?.wave && pack;
};

/**
 * The left column is one drawing with a knob, its key and a meter in it: whole
 * only while all of them come from the look that drew it. With one of them
 * changed it is FluidEQ's own column, with the pieces chosen. The full app's
 * knob, never the amp's: the amp has no column, and coming back from it would
 * have to fetch this one again.
 */
const columnPack = (): ILookPack | undefined => {
  const pack = ownedKnob(getAppKnobDesign())?.pack;
  return pack?.meter && wornInstrumentId('meter') === pack.id
    ? pack
    : undefined;
};

/**
 * A meter bought alone, or left by a theme one of whose other pieces was
 * changed: the look's own drawing of its column, seen through the meter's
 * place (`device/meterWindow.ts`).
 */
const meterPack = () => {
  const pack = ownedLookPack(wornInstrumentId('meter'));
  return columnPack() ? undefined : pack?.meter && pack;
};

const settle = () => {
  wearDevicesOf('sliders', slidersPack());
  wearDevicesOf('wave', wavePack());
  wearDevicesOf('column', columnPack());
  wearDevicesOf('meter', meterPack());
};

watchSliderHandle(settle);
watchKnobDesign(settle);
watchWornInstruments(settle);
settle();
