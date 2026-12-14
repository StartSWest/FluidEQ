/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { ipcMain } from 'electron';
import {
  readUnloadPreference,
  writeUnloadPreference,
} from '../unloadPreference';

/** What the tools menu shows: whether closing unloads the interface. */
export interface IUnloadPreferenceState {
  enabled: boolean;
}

const CHANNELS = ['unload-preference-get', 'unload-preference-set'] as const;

export const registerUnloadPreferenceIpc = ({
  userDataDir,
  logger,
}: {
  userDataDir: string;
  logger?: { error(message: string, ...details: unknown[]): void };
}) => {
  ipcMain.handle(
    'unload-preference-get',
    (): IUnloadPreferenceState => ({
      enabled: readUnloadPreference(userDataDir),
    }),
  );

  ipcMain.handle(
    'unload-preference-set',
    (_event, enabled: unknown): IUnloadPreferenceState => {
      if (typeof enabled === 'boolean') {
        try {
          writeUnloadPreference(userDataDir, enabled);
        } catch (error) {
          logger?.error('Could not save the unload preference', error);
        }
      }
      return { enabled: readUnloadPreference(userDataDir) };
    },
  );

  return {
    dispose: () =>
      CHANNELS.forEach((channel) => ipcMain.removeHandler(channel)),
  };
};
