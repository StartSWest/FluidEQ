/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusPlace } from '../plus/plusNavigation';
import WindowLookSection from './WindowLookSection';
import WornLooksSection from './WornLooksSection';

/**
 * The actions menu's second column: how the window looks
 * (`ActionsMenu`). The window's look, all of it: each part worn, with its
 * Brightness and Tint under the window theme and the sliders' size under
 * the sliders (`WornLooksSection`, `WindowLookSection`); every part's name
 * opens the Store where another is chosen.
 */
const ActionsMenuLook = ({
  onStorePlace,
}: {
  /** Opens the Store at a kind of look, on one look's page if given (`WornLooksSection`). */
  onStorePlace: (place: TPlusPlace, packId?: string) => void;
}) => (
  <div className="actions-menu__column is-look">
    <div className="actions-menu__prefs">
      <WornLooksSection
        onChoose={onStorePlace}
        themeColours={<WindowLookSection />}
      />
    </div>
  </div>
);

export default ActionsMenuLook;
