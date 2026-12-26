/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo, type ReactNode } from 'react';
import type { IChannelsJoined } from '../audio/channelLine';
import DeviceBoard from './DeviceBoard';
import { createDeviceDesk } from './deviceDesk';
import type { IDeviceFit } from './deviceFit';
import type { IDevicePiece, TDeviceEar } from './devicePiece';
import { DeviceDeskProvider } from './deviceStage';

interface IDevicePanelProps {
  piece: IDevicePiece;
  fit?: IDeviceFit;
  /** @see DeviceBoard */
  ear?: TDeviceEar;
  /** @see DeviceBoard */
  joinChannels?: () => IChannelsJoined;
  /** @see DeviceBoard */
  isSounding?: boolean;
  isOn: boolean;
  onFailed: (why: string) => void;
  /**
   * The page's own parts. Each control the device has a place for is laid
   * there (`DeviceHand`, a dial's `place`); the others are kept unseen,
   * because their menus and dialogs come from here.
   */
  children: ReactNode;
}

/** A part of the window drawn whole by a theme: its picture, and the app's own controls in it. */
const DevicePanel = ({
  piece,
  fit,
  ear,
  joinChannels,
  isSounding,
  isOn,
  onFailed,
  children,
}: IDevicePanelProps) => {
  // One for each piece worn: what the last one's hands said is not this one's.
  const desk = useMemo(() => ({ piece, desk: createDeviceDesk() }), [piece]);
  return (
    <DeviceDeskProvider value={desk.desk}>
      <div ref={desk.desk.setNotices} className="device-notices" />
      <DeviceBoard
        desk={desk.desk}
        piece={piece}
        fit={fit}
        ear={ear}
        joinChannels={joinChannels}
        isSounding={isSounding}
        isOn={isOn}
        onFailed={onFailed}
      />
      <div className="device-rest">{children}</div>
    </DeviceDeskProvider>
  );
};

export default DevicePanel;
