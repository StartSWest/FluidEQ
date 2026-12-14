/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import fs from 'fs';
import path from 'path';

/**
 * Whether closing the main window unloads its renderer to free memory, as
 * chosen in the tools menu. Off by default: with unloading on, the features
 * that live in the renderer (game profiles, per-song Auto EQ, shortcuts,
 * second outputs, tray quick controls) pause while the window is away.
 */
const FILE = 'unload-preference.json';

export const readUnloadPreference = (userDataDir: string): boolean => {
  try {
    const parsed: unknown = JSON.parse(
      fs.readFileSync(path.join(userDataDir, FILE), 'utf8'),
    );
    return (
      typeof parsed === 'object' &&
      parsed !== null &&
      'unloadOnClose' in parsed &&
      parsed.unloadOnClose === true
    );
  } catch {
    return false;
  }
};

export const writeUnloadPreference = (
  userDataDir: string,
  unloadOnClose: boolean,
) => {
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.writeFileSync(
    path.join(userDataDir, FILE),
    JSON.stringify({ unloadOnClose }),
  );
};
