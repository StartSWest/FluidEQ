/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import { isMemberLookId } from 'common/memberScenes';
import { isPremiumLookId } from 'common/scenePacks';
import {
  ownWindowRequest,
  ownWindowStops,
  type IOwnWindowChoice,
} from '../utils/ownWindow';
import { paletteForSide } from '../utils/rainbowPalette';
import { useStudioTintSource, windowTokensFor } from '../utils/sceneTintStore';
import { useThemeShade } from '../utils/theme';
import { isLightShade } from '../utils/themeShade';
import type { IWindowInkScope } from '../utils/windowInkScope';
import {
  useWindowTint,
  useWindowTintColour,
  useWindowTintSecondary,
} from '../utils/windowTint';
import { useShownGraphLookId } from './shownGraphScene';

/**
 * The window's own colours as a drawing scope (`windowInkScope.ts`), at
 * `brightness`: the tokens `SceneTint` would paint for a standard look, from
 * the same request (`ownWindowRequest`) through the same rule
 * (`windowTokensFor`), and the stops `RainbowSource` would choose for one
 * (`ownWindowStops`), worn for that side of the Brightness.
 */
export const ownWindowInk = (
  choice: IOwnWindowChoice,
  brightness: number,
): IWindowInkScope => {
  const tokens = windowTokensFor(ownWindowRequest(choice), brightness);
  const stops = paletteForSide(
    ownWindowStops(choice),
    isLightShade(brightness),
  );
  const key = `${stops.join(',')}|${Object.entries(tokens)
    .map(([token, value]) => `${token}=${value}`)
    .join(',')}`;
  return { tokens, stops, key };
};

/**
 * What the look picker draws its standard looks in: the window's own
 * colours while a scene lends the window its own, and undefined - the
 * window as it is - whenever picking a standard look would leave the
 * window's colours where they are.
 *
 * A standard look picked puts the window in its own colours (`SceneTint`),
 * so a tile drawn in the scene's colours showed colours the window drops
 * the moment it is chosen (Ivan, 2026-11-29: "it was just temporarily
 * displaying the current scene colour ... so let's show them in the
 * current app colour so they are real"). Under the graph's scene look that
 * is the scene lending its colours, or a scene on Original lending its glow
 * and its stops. The Studio's bench is the one asker a pick does not move,
 * so while it lends the window its project the tiles stay as the window is.
 */
export const useStandardLookInk = (): IWindowInkScope | undefined => {
  const studio = useStudioTintSource();
  const lookId = useShownGraphLookId();
  const tint = useWindowTint();
  const colour = useWindowTintColour();
  const second = useWindowTintSecondary();
  const brightness = useThemeShade();
  const isSceneShown = isPremiumLookId(lookId) || isMemberLookId(lookId);
  const isLending = isSceneShown && studio === undefined;
  return useMemo(
    () =>
      isLending
        ? ownWindowInk({ tint, colour, second }, brightness)
        : undefined,
    [isLending, tint, colour, second, brightness],
  );
};
