/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import type { TDeviceReader } from './deviceDesk';
import { useDeviceReader, useIsDevice } from './deviceStage';

interface IDevicePictureProps {
  /** Begins the page's readings for a device: its histories are its own. */
  read: () => TDeviceReader;
  /** The picture the page draws where it is no theme's device. */
  children: ReactNode;
}

const Readings = ({ read }: Pick<IDevicePictureProps, 'read'>) => {
  useDeviceReader(read);
  return undefined;
};

/**
 * A page's picture, or its readings alone: a theme's device draws them its
 * own way, and FluidEQ's picture is then not made at all.
 */
const DevicePicture = ({ read, children }: IDevicePictureProps) =>
  useIsDevice() ? <Readings read={read} /> : children;

export default DevicePicture;
