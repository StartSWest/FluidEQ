/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRESET_FEATURES_OFF } from '../../../common/features';
import { FeaturesColumn } from '../../components/FeaturesSection';
import '../../styles/ActionsMenu.scss';

/**
 * The parts the picture has switched off: the "Sound and player" way to
 * start, which leaves Online Media and Share Audio off, so one of the four
 * is lit and two switches stand off under it. Never the reader's own.
 */
const OFF = PRESET_FEATURES_OFF.player;

const nothing = () => undefined;

/**
 * Features, the main menu's last column, for the window chapter
 * (`helpChapters/start.ts`): the app's own column (`FeaturesColumn`) on the
 * menu's own surface, laid out as `ActionsMenu` lays it, on parts chosen
 * here. It took the place of the Controls picker's drawing in 3.0, when the
 * menu's Controls row left for the Look column's sliders and knobs rows.
 */
export default function FeaturesDrawing() {
  return (
    <div style={{ padding: 8 }}>
      <div
        className="workspace-header__menu actions-menu__panel"
        style={{ position: 'relative', inset: 'auto' }}
      >
        <div className="actions-menu__columns">
          <FeaturesColumn off={OFF} onChange={nothing} />
        </div>
      </div>
    </div>
  );
}
