/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useWornDevice } from '../device/wornDevices';
import StereoFieldMeter from '../graph/meter/StereoFieldMeter';
import { useGraphMeterHidden } from '../utils/graphStyle';
import { OUTPUT_PIECE } from './windowPlaces';

/**
 * What stands under the sound panel's cards, in the room they leave: the
 * worn theme's own drawing (`WindowDrawing.tsx`), and where it brings none,
 * and with no theme at all, the app's stereo meter. A theme's on its way
 * leaves the room empty, as its other pieces do.
 *
 * The room is the page's to give and never asked for: with none left it is
 * nothing tall, and the panel scrolls no further for it (`SoundPanel.scss`).
 */
const SoundPanelMeter = ({ isPaneShown }: { isPaneShown: boolean }) => {
  const own = useWornDevice('theme', OUTPUT_PIECE);
  const isHidden = useGraphMeterHidden();
  if (own !== undefined || isHidden) {
    return null;
  }
  return (
    <div className="sound-panel-meter">
      {isPaneShown && <StereoFieldMeter />}
    </div>
  );
};

export default SoundPanelMeter;
