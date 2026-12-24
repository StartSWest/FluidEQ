/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, type MutableRefObject, type ReactNode } from 'react';
import DevicePicture from '../device/DevicePicture';
import { useDeviceDrag } from '../device/deviceStage';
import startMicGateReader from '../device/readers/micGate';
import type { IMicLevel } from './useMicLevels';

interface IMicGateDeviceProps {
  latest: MutableRefObject<IMicLevel | undefined>;
  /** The engine answering on this mic with the gate on. */
  live: boolean;
  rangeDb: number;
  onThreshold: (db: number) => void;
  onCommit: () => void;
  /** The page's own picture, where no theme draws the card. */
  children: ReactNode;
}

/**
 * The gate's picture where a theme's device draws the page: the readings the
 * device is given, and the line where it opens, dragged on the device's own
 * picture. Among the card's children, because only there is the card's device
 * known.
 */
const MicGateDevice = ({
  latest,
  live,
  rangeDb,
  onThreshold,
  onCommit,
  children,
}: IMicGateDeviceProps) => {
  const heard = useRef({ live, rangeDb });
  heard.current = { live, rangeDb };
  useDeviceDrag('gate.line', {
    onDrag: (value) => {
      if (typeof value === 'number') {
        onThreshold(value);
      }
    },
    onEnd: onCommit,
  });
  return (
    <DevicePicture read={() => startMicGateReader(latest, () => heard.current)}>
      {children}
    </DevicePicture>
  );
};

export default MicGateDevice;
