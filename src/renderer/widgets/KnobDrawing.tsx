/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ownedKnob, packIdOf } from '../utils/controlPack';
import type { TKnobDesign } from '../utils/knobDesign';
import KnobDial, { type IKnobDialProps } from './KnobDial';
import PackDial from './PackDial';

/** What a knob's wrapper is called for the drawing in it: the app's own, or a pack's by its id. */
export const knobClassOf = (design: TKnobDesign) => {
  const id = packIdOf(design);
  return id === undefined ? `knob--k-${design}` : `knob--pk-${id}`;
};

interface IKnobDrawingProps extends IKnobDialProps {
  design: TKnobDesign;
}

/**
 * A dial's drawing for a design: the app's own knob (`KnobDial`), or a
 * Store pack's (`PackDial`) while the account has it. A pack it has not got
 * draws the app's own, so a dial is never empty.
 */
const KnobDrawing = ({ design, ...dial }: IKnobDrawingProps) => {
  const worn = ownedKnob(design);
  if (worn) {
    // eslint-disable-next-line react/jsx-props-no-spreading -- the dial's own props, handed on whole
    return <PackDial pack={worn.pack} knob={worn.part} {...dial} />;
  }
  // eslint-disable-next-line react/jsx-props-no-spreading -- the dial's own props, handed on whole
  return <KnobDial {...dial} />;
};

export default KnobDrawing;
