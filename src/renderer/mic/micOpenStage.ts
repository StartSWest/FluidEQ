/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import type { TMicStage } from './MicStageRail';

/**
 * The filter the Mic page is asked to open on, by whoever sends the window
 * there (a DSP skin put on from the photo of one of the mic's filters). The
 * page is not mounted when it is asked for, so the ask waits here.
 */
let asked: TMicStage | undefined;

export const openMicStageNext = (stage: TMicStage) => {
  asked = stage;
};

/** The Mic page's open filter: the first one, or the one just asked for. */
export const useMicOpenStage = () => {
  const open = useState<TMicStage>(() => asked ?? 'lowCut');
  // Spent by the page that opened on it: the next visit starts on the first.
  useEffect(() => {
    asked = undefined;
  }, []);
  return open;
};
