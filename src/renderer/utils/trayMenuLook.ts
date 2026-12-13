/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  TRAY_MENU_COLOURS,
  type ITrayMenuLook,
  type TTrayMenuColour,
} from '../../common/trayMenu';

/**
 * The window's colours as they are painted right now, for the tray's menu
 * (`common/trayMenu.ts`): a page with none of this document's stylesheets.
 * Read off `:root`, where the theme, the tint and a scene's accent all land,
 * and, wearing a Store theme, the layers its panes are drawn with
 * (`lookPackCss.ts`: pictures held as data, and gradients).
 *
 * One reading is one style recalculation of the page, so this is read when
 * the colours are known to have changed and when the menu opens, never on
 * every change of `:root`: a scene's tint writes there on every frame.
 */
const readTrayMenuLookNow = (): ITrayMenuLook => {
  const root = document.documentElement;
  const style = getComputedStyle(root);
  const colours: ITrayMenuLook['colours'] = {};
  (Object.keys(TRAY_MENU_COLOURS) as TTrayMenuColour[]).forEach((name) => {
    const value = style.getPropertyValue(TRAY_MENU_COLOURS[name]).trim();
    if (value) {
      colours[name] = value;
    }
  });
  if (root.dataset.themeSurfaces === undefined) {
    return { colours };
  }
  // The menu is a pane of the window; a theme that paints only the ground
  // shows that through its panes, and so does the menu.
  const surface = (['panes', 'ground'] as const)
    .map((name) => ({
      layers: style.getPropertyValue(`--theme-${name}-layers`).trim(),
      veil: style.getPropertyValue(`--theme-${name}-veil`).trim() || '100%',
      blend: style.getPropertyValue(`--theme-${name}-blend`).trim() || 'normal',
    }))
    .find(({ layers }) => layers !== '');
  return surface ? { colours, surface } : { colours };
};

export default readTrayMenuLookNow;
