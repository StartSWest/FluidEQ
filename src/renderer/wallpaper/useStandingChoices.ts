/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import {
  DEFAULT_WALLPAPER_FRAME_RATE,
  type TWallpaperFrameRate,
} from '../../common/wallpaperFrameRate';
import { useWallpaperState } from './wallpaperStore';

/**
 * The Set dialog's two settings that belong to every monitor rather than the
 * ones chosen: pausing on battery, and how often the backgrounds draw. Each
 * shows what main holds until it is touched, and Set sends what is shown, so
 * every monitor playing follows it.
 */
const useStandingChoices = () => {
  const { pauseOnBattery: savedBattery, frameRate: savedFrameRate } =
    useWallpaperState();
  const [batteryChoice, setPauseOnBattery] = useState<boolean>();
  const [frameRateChoice, setFrameRate] = useState<TWallpaperFrameRate>();
  return {
    pauseOnBattery: batteryChoice ?? savedBattery,
    setPauseOnBattery,
    // A main started before the backgrounds had a rate of their own says
    // none: they start where a new install does.
    frameRate:
      frameRateChoice ?? savedFrameRate ?? DEFAULT_WALLPAPER_FRAME_RATE,
    setFrameRate,
  };
};

export default useStandingChoices;
