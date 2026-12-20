/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import type { IMenuFrame } from '../widgets/menuFrame';
import { useLookBar } from './lookBar';
import { LOOK_PICKER_SIZING } from './lookPickerResize';

/** As tall as its rows, up to this; under the second, the bar's other side. */
const MAX_HEIGHT = 640;
export const LOOK_BAR_MIN_HEIGHT = 280;

/**
 * Where Edit look stands on the graph's bar, a scene's (`SceneLookMenu`) or a
 * style's (`StyleLookMenu`): as wide as the gallery the bar opens into, or
 * the width that gallery is kept at; under the bar, off the picture its
 * settings are judged by, or over it while the gallery is under it.
 */
const useLookBarFrame = (isOpen: boolean): IMenuFrame => {
  const gallery = useLookBar()?.gallery;
  // Read as it opens: the width the gallery is kept at, which it would take.
  const kept = useMemo(
    () => (isOpen ? LOOK_PICKER_SIZING.read().width : 0),
    [isOpen],
  );
  return {
    width: gallery?.width ?? kept,
    nudge: 0,
    side: gallery?.side === 'down' ? 'up' : 'down',
    height: MAX_HEIGHT,
  };
};

export default useLookBarFrame;
