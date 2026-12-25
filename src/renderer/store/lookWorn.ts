/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListing } from '../../common/lookStore';
import { packChoice } from '../utils/controlPack';
import { setKnobDesign, useKnobDesign } from '../utils/knobDesign';
import { setSliderHandle, useSliderHandle } from '../utils/sliderHandle';
import { useSelectedLookId } from '../utils/graphStyle';
import { storeLookId } from '../utils/storeGraphLooks';
import { useLookStore } from './lookStoreState';
import { takeOffPiece } from './takeOffPiece';
import { useWornLooks, wornWindowTheme } from './wornLooks';
import { useWornInstruments } from './wornInstruments';

/**
 * Wearing a knob's or a slider's pack: its knob and its handle, whichever it
 * brings, in place of what was worn; taken off, the worn theme's own come
 * back, or the app's.
 */
export const useWornControls = (id: string) => {
  const { packs } = useLookStore();
  const handle = useSliderHandle();
  const design = useKnobDesign();
  const recipe = packs.find((pack) => pack.id === id)?.controls;
  const choice = packChoice(id);
  const isWorn =
    (recipe?.knob !== undefined && design === choice) ||
    (recipe?.slider !== undefined && handle === choice);
  return {
    isWorn,
    wear: () => {
      if (recipe?.knob) {
        setKnobDesign(choice);
      }
      if (recipe?.slider) {
        setSliderHandle(choice);
      }
    },
    takeOff: () => {
      if (design === choice) {
        takeOffPiece('knob', wornWindowTheme());
      }
      if (handle === choice) {
        takeOffPiece('slider', wornWindowTheme());
      }
    },
  };
};

/**
 * Whether the window wears this look now, as each kind is worn: the window's
 * theme, the DSP's skin, the graph's style, or the knob and the handle. One
 * answer for a look's page and its card (Ivan, 2026-12-14: "show what is the
 * selected theme"), so the two never disagree.
 */
export const useLookWorn = (look: ILookListing): boolean => {
  const worn = useWornLooks();
  const controls = useWornControls(look.id);
  const selectedLookId = useSelectedLookId();
  const instruments = useWornInstruments();
  switch (look.kind) {
    case 'theme':
      return worn.theme === look.id;
    case 'rack':
      return worn.rack === look.id;
    case 'graph':
      return selectedLookId === storeLookId(look.id);
    case 'knob':
    case 'slider':
      return controls.isWorn;
    case 'wave':
    case 'meter':
      return instruments[look.kind] === look.id;
    default:
      return false;
  }
};
