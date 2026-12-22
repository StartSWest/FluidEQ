/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useMemo } from 'react';
import { useAppKnobDesign } from '../utils/knobDesign';
import { useSelectedLookId } from '../utils/graphStyle';
import { useAppSliderHandle } from '../utils/sliderHandle';
import { useWornInstruments } from '../store/wornInstruments';
import { useWornLooks } from '../store/wornLooks';
import type { IWornChoices } from '../store/wornLooksReport';

/** What each place of the window has chosen now, as one value. */
export default function useWornChoices(): IWornChoices {
  const { rack, theme } = useWornLooks();
  const { wave, meter } = useWornInstruments();
  const knob = useAppKnobDesign();
  const slider = useAppSliderHandle();
  const graph = useSelectedLookId();
  return useMemo(
    () => ({ theme, rack, graph, wave, meter, slider, knob }),
    [theme, rack, graph, wave, meter, slider, knob],
  );
}
