/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback } from 'react';
import type { ErrorDescription } from 'common/errors';
import { setGain } from '../utils/equalizerApi';
import { FilterActionEnum, useFluidEqShell } from '../utils/FluidEqContext';
import { useLatestCall } from '../utils/utils';

/** Writes a band's gain from one of the amp's faders. */
const useBandGain = (bandId: string) => {
  const { dispatchFilter, setGlobalError } = useFluidEqShell();
  // The screen first, then the engine — the order the EQ page keeps, so the
  // slider does not jitter while the write is on its way.
  const write = useCallback(
    async (gain: number) => {
      dispatchFilter({
        type: FilterActionEnum.GAIN,
        id: bandId,
        newValue: gain,
      });
      await setGain(bandId, gain);
    },
    [bandId, dispatchFilter],
  );
  // One write in flight and the newest position waiting behind it: the EQ
  // page's own pace, so a drag here reaches the engine as a drag there does.
  const throttled = useLatestCall(write);
  return useCallback(
    async (gain: number) => {
      try {
        await throttled(gain);
      } catch (e) {
        setGlobalError(e as ErrorDescription);
      }
    },
    [setGlobalError, throttled],
  );
};

export default useBandGain;
