/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { PRESET_FEATURES_OFF } from '../../../../common/features';
import { FeaturesColumn } from '../../FeaturesSection';
import '../../../styles/ActionsMenu.scss';

/**
 * The column as the slide lays it out, in its own pixels: taller than it is
 * wide, so the slide stands it down its whole height (`LitSlide`'s
 * `isTall`), where the menu's rows read at their own size even in a small
 * window. Beside the Look column it was drawn at a third of that.
 */
export const FEATURES_MENU = { width: 300, height: 430 } as const;

/**
 * The parts the picture has switched off: the "Sound and player" preset,
 * which leaves Online Media and Share Audio off, so one preset is lit and
 * two switches stand off under it.
 */
const OFF = PRESET_FEATURES_OFF.player;

const nothing = () => undefined;

/**
 * The main menu's Features column, on the menu's own surface: the app's own
 * column (`FeaturesColumn`) on parts chosen here. The real one reads which
 * parts this computer runs; a picture never shows that.
 */
export default function FeaturesMenu() {
  return (
    <div
      className="tour-features-menu workspace-header__menu actions-menu__panel"
      style={{ width: FEATURES_MENU.width }}
    >
      <FeaturesColumn off={OFF} onChange={nothing} />
    </div>
  );
}
