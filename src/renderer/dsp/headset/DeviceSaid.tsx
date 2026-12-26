/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDeviceControl } from '../../device/deviceDesk';
import { useDeviceControl } from '../../device/deviceStage';

/**
 * Something a theme's device writes and no control of the page says: the name
 * of what plays, the library's own line. Nothing on a page with no device.
 */
const DeviceSaid = ({
  id,
  control,
}: {
  id: string;
  control: IDeviceControl | undefined;
}) => {
  useDeviceControl(id, control);
  return undefined;
};

export default DeviceSaid;
