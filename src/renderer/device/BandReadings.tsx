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
import { useDeviceReader } from './deviceStage';
import startMainEqReader, { type IMainEqSound } from './readers/mainEq';

/** What lights a row of bands: the sound at each one's frequency. */
const BandReadings = ({ frequencies }: { frequencies: readonly number[] }) => {
  useLiveAudioCapture();
  const points = useRef<IMainEqSound['points']>([]);
  useLiveAudioFrameListener(({ graphPoints }) => {
    points.current = graphPoints;
  });
  const latest = useRef(frequencies);
  latest.current = frequencies;
  useDeviceReader(() =>
    startMainEqReader(() => ({
      points: points.current,
      frequencies: latest.current,
    })),
  );
  return undefined;
};

export default BandReadings;
