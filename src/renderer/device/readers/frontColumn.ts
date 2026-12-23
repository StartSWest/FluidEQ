/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TDeviceReader } from '../deviceDesk';
import {
  createFrameClock,
  createFrontLevels,
  type IFrontSound,
} from './frontLevels';

/** The output meter in the left column, for a device. */
const startFrontColumnReader = (sound: IFrontSound): TDeviceReader => {
  const since = createFrameClock();
  const levels = createFrontLevels();
  return (now) => ({
    ...levels(now, since(now), sound.frame(), sound.published()),
  });
};

export default startFrontColumnReader;
