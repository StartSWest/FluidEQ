/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import ControlsPicker from './controls/ControlsPicker';
import ControlsRow from './controls/ControlsRow';
import { controlsHoldOver, type IControlsHold } from './controls/controlsHold';
import type { TPlusPlace } from '../plus/plusNavigation';
import WindowLookSection from './WindowLookSection';
import WornLooksSection from './WornLooksSection';

/**
 * The actions menu's second column: how the window looks
 * (`ActionsMenu`). The window's look, all of it (`WindowLookSection`: the
 * graph's Window colours menu moved here whole; Ivan, 2026-11-16), and under
 * it Controls, whose press turns the column into the picker of the sliders'
 * handles and the dials (`ControlsPicker`) until its key back is pressed.
 * The menu closing closes the picker with it: it is part of the panel.
 */
const ActionsMenuLook = ({
  onStore,
  onStorePlace,
}: {
  onStore: () => void;
  /** Opens the Store where more of a kind of look are (`WornLooksSection`). */
  onStorePlace: (place: TPlusPlace) => void;
}) => {
  const [picking, setPicking] = useState<{ hold?: IControlsHold }>();
  // The picker has been left by its own key: the keyboard goes back to the
  // row it was opened from, and the rows come back from the left. Not on
  // the menu's first opening, whose focus and arrival are the menu's own.
  const [wasPicking, setWasPicking] = useState(false);

  return (
    <div className="actions-menu__column is-look">
      {picking ? (
        <ControlsPicker
          hold={picking.hold}
          onStore={onStore}
          onBack={() => {
            setPicking(undefined);
            setWasPicking(true);
          }}
        />
      ) : (
        <div className={`actions-menu__prefs${wasPicking ? ' is-back' : ''}`}>
          <WindowLookSection />
          <ControlsRow
            takesFocus={wasPicking}
            onOpen={(from) =>
              setPicking({
                hold: controlsHoldOver(from.closest('.actions-menu__prefs')),
              })
            }
          />
          <WornLooksSection onChoose={onStorePlace} />
        </div>
      )}
    </div>
  );
};

export default ActionsMenuLook;
