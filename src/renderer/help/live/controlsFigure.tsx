/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import ControlsPickerFace from '../../components/controls/ControlsPickerFace';
import '../../styles/ActionsMenu.scss';

/**
 * Controls, as the window's menu shows it once its row is pressed, for the
 * window chapter (`helpChapters/start.ts`): the picker's own face
 * (`ControlsPickerFace`), wearing the handle and the dial the app starts
 * with, never the reader's, in the menu's look column, its markup as
 * `ActionsMenu` lays it. The real picker reads and wears the reader's
 * choice.
 */
export default function ControlsDrawing() {
  return (
    <div style={{ padding: 8 }}>
      <div
        className="workspace-header__menu actions-menu__panel"
        style={{ position: 'relative', inset: 'auto' }}
      >
        <div className="actions-menu__columns">
          <div className="actions-menu__column is-look">
            <ControlsPickerFace
              handle="rect"
              design="classic"
              size="m"
              isLive={false}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
