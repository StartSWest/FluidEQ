/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { REST_PICTURE_ID, REST_PICTURE_KEY } from 'common/restPicture';

/**
 * The app's two hands on the picture a window comes back behind
 * (`common/restPicture.ts`): keeping it as this page is about to be taken
 * away, and taking it off once the app has drawn itself under it. Showing it
 * is not here: that is done before the app's script has even been read.
 */

/**
 * Keeps the picture for the page that will be loaded here when the window is
 * wanted; '' or anything that is no picture forgets the one kept. False when
 * it could not be kept: the window then comes back on its own ground.
 */
export const keepRestPicture = (source: unknown): boolean => {
  try {
    if (typeof source === 'string' && source !== '') {
      window.sessionStorage.setItem(REST_PICTURE_KEY, source);
    } else {
      window.sessionStorage.removeItem(REST_PICTURE_KEY);
    }
    return true;
  } catch {
    // Full, or refused: no picture is not a reason to keep the window whole.
    return false;
  }
};

/** The app has drawn itself: the picture over it is taken away. */
export const dropRestPicture = (): void => {
  document.getElementById(REST_PICTURE_ID)?.remove();
};
