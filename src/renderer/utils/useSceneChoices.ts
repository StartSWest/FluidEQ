/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import type { ISceneColourValues } from './sceneAppColours';
import { useSceneColourChoice } from './sceneColourChoiceStore';
import { useListenerParams } from './sceneParamStore';

/**
 * Everything the listener set in `lookId` that says what colour it is: its
 * controls, a choice among which can swap its palette (`sceneShowWhen.ts`),
 * and its colours. The one answer for whatever draws the scene and for
 * whatever the window takes from it, so the two cannot part. One object per
 * change; undefined while nothing was set.
 */
const useSceneChoices = (lookId: string): ISceneColourValues | undefined => {
  const params = useListenerParams(lookId);
  const colours = useSceneColourChoice(lookId);
  return useMemo(
    () =>
      params || colours
        ? { ...(params ? { params } : {}), ...colours }
        : undefined,
    [params, colours],
  );
};

export default useSceneChoices;
