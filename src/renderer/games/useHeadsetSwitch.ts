/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import useActiveLayers from '../components/useActiveLayers';

/**
 * The headphone correction of the sound playing now, as a switch: the
 * Gaming Lab's rail lamp and its row's switch (`gamingStages.ts`). The
 * same layer and the same switch the EQ page's chip has, so turning it off
 * keeps the correction and its strength for when it comes back; only the
 * chip's × or a pick of another takes it away.
 */
const useHeadsetSwitch = () => {
  const active = useActiveLayers();
  const layer = active.layers.find(({ key }) => key === 'headphone');
  const isOn =
    layer !== undefined &&
    (layer.feature === undefined || !active.isBypassed(layer.feature)) &&
    (layer.strength ?? 1) > 0;
  return {
    active,
    hasCorrection: layer !== undefined,
    isOn,
    toggle: () => {
      if (layer) {
        active.toggle(layer);
      }
    },
  };
};

export default useHeadsetSwitch;
