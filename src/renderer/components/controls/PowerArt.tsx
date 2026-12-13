/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import PowerGlyph from '../../icons/PowerGlyph';
import type { TKnobDesign } from '../../utils/knobDesign';
import { powerKeyOf } from '../../utils/powerKey';

interface IPowerArtProps {
  /** The knob it goes with: a knob says which power key is worn. */
  design: TKnobDesign;
}

/**
 * FluidEQ's own switch as the picker shows it (`ControlsSample`; Ivan,
 * 2026-12-11: "in the preview show the power button too"): the key that
 * goes with the knob beside it, switched on, so a knob reached for shows
 * the switch it brings before it is chosen. A Store knob's key is its
 * pack's (`powerKey.tsx`); the app's own switch, which is the side bar's
 * own paint, is drawn again at this size (`ControlsPicker.scss`). A
 * picture, not a switch: nothing here is pressed.
 */
const PowerArt = ({ design }: IPowerArtProps) => {
  const key = powerKeyOf(design);
  return (
    <span
      className={
        key.layers
          ? `power-art${key.className}`
          : 'power-art power-art--classic'
      }
      aria-hidden="true"
    >
      {key.layers}
      <PowerGlyph />
    </span>
  );
};

export default PowerArt;
