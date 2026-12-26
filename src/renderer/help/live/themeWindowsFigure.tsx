/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import device from '../../../../assets/store/dress/theme-device.jpg';
import player from '../../../../assets/store/dress/theme-player.jpg';
import theWindow from '../../../../assets/store/dress/theme-window.jpg';
import '../../styles/ThemeWindowsFigure.scss';

/**
 * What a window theme is since 3.1, in three pictures of the app itself: a
 * whole window, a filter as a device of its theme's, and the Compact player.
 * Pictures and no live parts: a theme's drawings come from Plus and are not
 * on this computer until somebody wears one.
 */
export default function ThemeWindowsDrawing() {
  return (
    <div className="theme-windows-figure">
      <img
        className="theme-windows-figure__window"
        src={theWindow}
        alt=""
        draggable={false}
      />
      <img
        className="theme-windows-figure__device"
        src={device}
        alt=""
        draggable={false}
      />
      <img
        className="theme-windows-figure__player"
        src={player}
        alt=""
        draggable={false}
      />
    </div>
  );
}
