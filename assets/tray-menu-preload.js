/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * The tray menu's only way out of its page (`assets/tray-menu.html`,
 * `src/main/trayMenu.ts`): five messages by name and nothing else of
 * Electron's. Plain script, because a sandboxed page's preload is loaded as
 * a file and this window is opened with none of the app's bundles behind it.
 * The channel names are `src/common/trayMenu.ts`'s, pinned to these by
 * `trayMenuPage.test.ts`.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a sandboxed preload has no other way to reach Electron
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('trayMenu', {
  /** What to draw, and whether the menu is opening (as against changing while open). */
  onModel: (listener) => {
    ipcRenderer.on('tray-menu-page-model', (_event, model, opening) =>
      listener(model, opening === true),
    );
  },
  /** The page can take a model now. */
  ready: () => ipcRenderer.send('tray-menu-page-ready'),
  /** The model is laid out, at this size: main places the window and shows it. */
  drawn: (size) => ipcRenderer.send('tray-menu-page-drawn', size),
  act: (name) => ipcRenderer.send('tray-menu-page-act', name),
  close: () => ipcRenderer.send('tray-menu-page-close'),
});
