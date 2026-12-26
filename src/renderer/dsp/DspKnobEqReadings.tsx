/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef } from 'react';
import {
  useLiveAudioCapture,
  useLiveAudioFrameListener,
} from '../audio/LiveAudioContext';
import { useDeviceReader } from '../device/deviceStage';
import startKnobEqReader from '../device/readers/knobEq';
import type { IOutputLevel } from '../graph/outputLevel';

/**
 * The needles' levels for a theme's device, from the capture the page's own
 * needles read (`DspKnobEqNeedles.tsx`): the device draws them its own way.
 */
const DspKnobEqReadings = ({ isOn }: { isOn: boolean }) => {
  useLiveAudioCapture(isOn);
  const levels = useRef<readonly IOutputLevel[]>([]);
  useLiveAudioFrameListener(({ outputLevels }) => {
    levels.current = outputLevels;
  });
  useDeviceReader(() => startKnobEqReader(() => levels.current));
  return undefined;
};

export default DspKnobEqReadings;
