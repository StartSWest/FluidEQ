/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactElement } from 'react';
import ControlLayers from '../store/ControlLayers';
import { ownedPower, packIdOf } from './controlPack';
import { useKnobDesign, type TKnobDesign } from './knobDesign';

/**
 * FLUIDEQ'S OWN SWITCH, AS THE KNOB WORN DRAWS IT. The app's own knob keeps
 * the app's own switch; a Store knob that brings a power key (Ivan,
 * 2026-12-11: "when user selects a knob it also sets its matching power
 * button, same for amp ui") draws the switch as its pack says, in the side
 * bar, in the amp and in the picker's sample (`ControlsPack.scss`). There
 * is nothing to choose: the knob says it.
 *
 * `className`: what the switch wears on top of its own classes, with a
 * space in front, or nothing. `layers`: what it draws on its disc, under
 * its sign.
 */
export interface IPowerKey {
  className: string;
  layers: ReactElement | null;
}

const NONE: IPowerKey = { className: '', layers: null };

/** The key a knob design brings, if it brings one and the account has it. */
export const powerKeyOf = (design: TKnobDesign): IPowerKey => {
  const worn = ownedPower(design);
  const id = packIdOf(design);
  if (!worn || id === undefined) {
    return NONE;
  }
  return {
    className: ` power-key power-key--pk-${id}`,
    layers: (
      <span className="ctl-layer-box" aria-hidden="true">
        <ControlLayers pack={worn.pack} part="p" layers={worn.part.layers} />
      </span>
    ),
  };
};

/** The key the window's own knob brings: read by the side bar's switch and the amp's. */
const usePowerKey = (): IPowerKey => powerKeyOf(useKnobDesign());

export default usePowerKey;
