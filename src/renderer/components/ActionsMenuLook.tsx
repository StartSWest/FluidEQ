/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import ControlsPicker from './controls/ControlsPicker';
import { controlsHoldOver, type IControlsHold } from './controls/controlsHold';
import type { TPlusPlace } from '../plus/plusNavigation';
import WindowLookSection from './WindowLookSection';
import WornLooksSection, { type TWornControl } from './WornLooksSection';

/**
 * The actions menu's second column: how the window looks
 * (`ActionsMenu`). The window's look, all of it: each part worn, with its
 * Brightness and Tint under the window theme (`WornLooksSection`,
 * `WindowLookSection`), and the sliders' and knobs' rows turn the column
 * into the picker of the handles and the dials (`ControlsPicker`) until
 * its key back is pressed.
 * The menu closing closes the picker with it: it is part of the panel.
 */
const ActionsMenuLook = ({
  onStore,
  onStorePlace,
}: {
  onStore: () => void;
  /** Opens the Store at a kind of look, on one look's page if given (`WornLooksSection`). */
  onStorePlace: (place: TPlusPlace, packId?: string) => void;
}) => {
  const [picking, setPicking] = useState<{
    hold?: IControlsHold;
    from: TWornControl;
  }>();
  // The picker has been left by its own key: the keyboard goes back to the
  // row it was opened from, and the rows come back from the left. Not on
  // the menu's first opening, whose focus and arrival are the menu's own.
  const [backTo, setBackTo] = useState<TWornControl>();

  return (
    <div className="actions-menu__column is-look">
      {picking ? (
        <ControlsPicker
          hold={picking.hold}
          onStore={onStore}
          onBack={() => {
            setBackTo(picking.from);
            setPicking(undefined);
          }}
        />
      ) : (
        <div className={`actions-menu__prefs${backTo ? ' is-back' : ''}`}>
          {/* The window's whole look, the Brightness and Tint under its
              theme; the sliders' and the knobs' rows open the Controls
              picker, which stood here as a row of its own
              (`WornLooksSection`). */}
          <WornLooksSection
            onChoose={onStorePlace}
            onControls={(from, control) =>
              setPicking({
                hold: controlsHoldOver(from.closest('.actions-menu__prefs')),
                from: control,
              })
            }
            focusControl={backTo}
            themeColours={<WindowLookSection />}
          />
        </div>
      )}
    </div>
  );
};

export default ActionsMenuLook;
