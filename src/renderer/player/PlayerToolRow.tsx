/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ReactNode } from 'react';
import '../styles/EqLayers.scss';

/**
 * The sound section's bottom row: the EQ page's own tools in the EQ page's
 * own order (Ivan, 2026-11-27: "same order as in the full app"), in the
 * classes that page draws them with, so they wear its flat face.
 *
 * Laid out the amp's own way rather than fitted the page's way (Ivan,
 * 2026-11-28: "on the bottom we do all others as icons", "curves ... all
 * room left so auto eq on the right always"): the band tools as their glyphs,
 * the curves stretched over whatever room is left, the EQ mode saying its
 * state, Auto EQ at the right end with its name (`_miniPlayerSound.scss`).
 * At the amp's one width that is one line in every language, so nothing is
 * measured and nothing gives up its word at a narrower moment.
 */
const PlayerToolRow = ({ children }: { children: ReactNode }) => (
  <div className="eq-layer-tabs player-sound__tools">
    <div className="eq-layer-tabs__slot">
      <div className="eq-layer-tabs__tools">{children}</div>
    </div>
  </div>
);

export default PlayerToolRow;
