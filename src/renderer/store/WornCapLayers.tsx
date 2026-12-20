/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ownedSlider } from '../utils/controlPack';
import { useSliderHandle } from '../utils/sliderHandle';
import ControlLayers from './ControlLayers';

/**
 * The layers of the Store handle the window wears, for a slider's cap to
 * hold (`RangeInput`, `PlayerFader`): nothing with the app's own handles,
 * which draw themselves. A component of its own so a change of handle
 * re-renders the caps and not the sliders round them.
 */
const WornCapLayers = () => {
  const worn = ownedSlider(useSliderHandle());
  return worn ? (
    <ControlLayers pack={worn.pack} part="c" layers={worn.part.cap} />
  ) : null;
};

export default WornCapLayers;
