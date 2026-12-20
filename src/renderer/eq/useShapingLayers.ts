/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import useActiveLayers from '../components/useActiveLayers';
import { useFluidEqContext } from '../utils/FluidEqContext';

/**
 * The layers shaping what is heard right now, by their key (`eq`, `tone`,
 * `headphone`, `convolution`...): set to something, switched on in the
 * curves menu, and the equalizer on. The same chips the curves menu lists,
 * less the ones it draws hollow (`CurvesPicker`), so a tab's lamp and the
 * menu's dot never disagree (Ivan, 2026-12-18: "show somehow when Tone is
 * affecting the sound due to some values set").
 */
const useShapingLayers = (): ReadonlySet<string> => {
  const { layers, isBypassed } = useActiveLayers();
  const { isEnabled } = useFluidEqContext();
  return useMemo(
    () =>
      new Set(
        isEnabled
          ? layers
              .filter(
                (layer) =>
                  !layer.isInactive &&
                  !(layer.feature && isBypassed(layer.feature)),
              )
              .map((layer) => layer.key)
          : [],
      ),
    [isBypassed, isEnabled, layers],
  );
};

export default useShapingLayers;
