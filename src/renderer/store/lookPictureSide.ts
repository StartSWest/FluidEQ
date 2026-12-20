/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import {
  previewsForSide,
  type ILookListing,
  type ILookPreviewRef,
} from '../../common/lookStore';
import { useLightWindow } from '../utils/windowSide';

/**
 * A Store picture as in the theme the person has (Ivan, 2026-12-13: "Quiero
 * que se vean las tarjetas como en el tema actual que tenga la persona"). A
 * knob's or a slider's pictures are drawn as on a dark window and as on a
 * light one, and the card shows the one for the window it is on.
 *
 * IN THEIR OWN COLOURS, ALWAYS, so the Store matches what the window will
 * wear (Ivan, 2026-12-14: "so the store matches the realtime"). They used to
 * be turned round the colour wheel to the window's accent, when a picture was
 * the control alone on a see-through ground. Now a slider brings its whole
 * panel and a knob its own material, and the turn turned the material too: a
 * walnut slider's wood came out blue ("why showing blue and is wood??",
 * "this is happening to lot of them").
 */

/** A look's pictures for the window this is drawn on. */
const useShownPreviews = (look: ILookListing): ILookPreviewRef[] => {
  const isLight = useLightWindow();
  return useMemo(
    () => previewsForSide(look.previews, isLight ? 'light' : 'dark'),
    [look.previews, isLight],
  );
};

export default useShownPreviews;
