/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import DevicePanel from '../device/DevicePanel';
import { columnFit, type IDeviceFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
import startFrontColumnReader from '../device/readers/frontColumn';
import { leaveDevice } from '../device/wornDevices';
import {
  FRONT_COLUMN,
  FrontReadings,
  useFrontSound,
} from '../shell/frontSound';
import '../styles/FrontDevices.scss';

/**
 * As wide as the column, and never taller than it: a window lower than the
 * drawing's lowest shows all of it a little smaller, and nothing scrolls.
 */
const SIDE_BAR_FIT: IDeviceFit = {
  ...columnFit,
  width: ({ width, height }, plan) =>
    Math.min(width, (height * plan.width) / plan.height),
};

interface ISideBarDeviceProps {
  piece: IDevicePiece;
  /** The equaliser is on, and the engine is where it is heard. */
  isOn: boolean;
  /** The column's own controls: each lays itself where the theme drew it. */
  children: ReactNode;
}

/**
 * The left column drawn by the worn theme, its output meter with it (Ivan,
 * 2026-12-22: "also want the same treatment for the left side bar of the app
 * and the top wave and the meter"). What the hand works is the column's own.
 */
const SideBarDevice = ({ piece, isOn, children }: ISideBarDeviceProps) => {
  const { sound, isSounding } = useFrontSound();
  return (
    <div className="side-bar__device">
      <DevicePanel
        piece={piece}
        fit={SIDE_BAR_FIT}
        isSounding={isSounding}
        isOn={isOn}
        onFailed={(why) => leaveDevice('column', FRONT_COLUMN, why)}
      >
        <FrontReadings start={() => startFrontColumnReader(sound)} />
        {children}
      </DevicePanel>
    </div>
  );
};

export default SideBarDevice;
