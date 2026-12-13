/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ErrorDescription } from 'common/errors';
import { hasHeadphoneCorrection } from '../../common/headphone';
import {
  setHeadphone as setHeadphoneApi,
  setLayerBypass,
} from '../utils/equalizerApi';
import { useFluidEqContext } from '../utils/FluidEqContext';

/**
 * The headphone correction of the sound playing now, as a switch: the
 * lamp and switch of its row on the DSP page's rail and the Gaming Lab's
 * (`sections.ts`, `gamingStages.ts`). The same switch the EQ page's chip is
 * (`useActiveLayers`' toggle): off keeps the correction and its strength
 * for when it comes back; only the chip's × or another pick takes it away.
 * Read straight from the window's state, not through the chips' list, which
 * names every layer and asks main for an OPRA label: the rail is on screen
 * on every page of the rack.
 */
const useHeadsetSwitch = () => {
  const { headphone, setHeadphone, bypassed, refreshState, setGlobalError } =
    useFluidEqContext();
  const hasCorrection = hasHeadphoneCorrection(headphone);
  const intensity = headphone?.intensity ?? 0;
  const isBypassed = bypassed.includes('headphone');
  return {
    hasCorrection,
    isOn: hasCorrection && !isBypassed && intensity > 0,
    toggle: () => {
      if (!hasCorrection) {
        return;
      }
      const turningOn = isBypassed || intensity <= 0;
      const strength =
        turningOn && intensity <= 0
          ? (async () => {
              // From zero a switch goes to full, as the chip's does.
              setHeadphone(
                headphone ? { ...headphone, intensity: 1 } : undefined,
              );
              await setHeadphoneApi(1);
            })()
          : Promise.resolve();
      strength
        .then(() => setLayerBypass('headphone', !turningOn))
        .then(() => refreshState())
        .catch((error: unknown) => setGlobalError(error as ErrorDescription));
    },
  };
};

export default useHeadsetSwitch;
