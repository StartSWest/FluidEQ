/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useDeviceNotices } from './deviceStage';

/**
 * What a page has to say beside its controls (an engine too old for the
 * stage, with its update; a preset saved). A theme's device draws the page
 * but not these: there they stand at its head, in the app's own look, and
 * elsewhere where the page writes them.
 */
const DeviceNotice = ({ children }: { children: ReactNode }) => {
  const { isDevice, place } = useDeviceNotices();
  if (!isDevice) {
    return children;
  }
  return place ? createPortal(children, place) : undefined;
};

export default DeviceNotice;
