/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import DevicePanel from '../device/DevicePanel';
import { columnFit, type IDeviceFit } from '../device/deviceFit';
import type { IDevicePiece } from '../device/devicePiece';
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
 *
 * Its height is asked for in whole units, so a drawing made for this very room
 * may be half a unit taller than it. That is no lower window: taken for one,
 * the column lost a pixel of its width and with it seven or eight of its
 * height, at every other height of the window, and its foot stood above those
 * of the panes beside it (Ivan, 2026-12-25: "all needs to be aligned top and
 * bottom").
 */
export const SIDE_BAR_FIT: IDeviceFit = {
  ...columnFit,
  width: ({ width, height }, plan) => {
    const whole = (height * plan.width) / plan.height;
    return whole > width - 1 ? width : whole;
  },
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
        ear="front-column"
        isSounding={isSounding}
        isOn={isOn}
        onFailed={(why) => leaveDevice('column', FRONT_COLUMN, why)}
      >
        <FrontReadings ear="front-column" sound={sound} />
        {children}
      </DevicePanel>
    </div>
  );
};

export default SideBarDevice;
