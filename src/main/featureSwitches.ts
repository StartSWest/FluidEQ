/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import { ipcMain } from 'electron';
import {
  FEATURES_FILE,
  FEATURES_GET_CHANNEL,
  FEATURES_SET_CHANNEL,
  readFeaturesOff,
  sameFeaturesOff,
  type TFeature,
  type TFeaturesOff,
} from '../common/features';
import writeFileAtomically from './atomicWrite';

/**
 * Which of FluidEQ's parts are switched off (`common/features.ts`), as main
 * keeps it.
 *
 * A file of its own in the data folder, read once at module load, because
 * what is off has to be known before anything that costs is started: the
 * Library's rescan when the window shows, Online Media's browser session,
 * the rack written for every output. The window keeps a copy for its first
 * frame and sends every change here, where it is written down and told to
 * whatever stops or starts a part.
 */
export interface IFeatureSwitches {
  readonly off: () => TFeaturesOff;
  readonly isOn: (feature: TFeature) => boolean;
  /** Told after a change is written, with what was off before it. */
  readonly onChange: (
    listener: (off: TFeaturesOff, before: TFeaturesOff) => void,
  ) => () => void;
  /** Everything on, as a new install has it (the main menu's reset). */
  readonly reset: () => void;
  readonly dispose: () => void;
}

const readFile = (filePath: string): TFeaturesOff => {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    return typeof parsed === 'object' && parsed !== null && 'off' in parsed
      ? readFeaturesOff(parsed.off)
      : [];
  } catch {
    // Never chosen, or unreadable: everything on, as FluidEQ comes.
    return [];
  }
};

export const registerFeatureSwitches = ({
  userDataDir,
  logger,
}: {
  userDataDir: string;
  logger: { error(message: string, ...details: unknown[]): void };
}): IFeatureSwitches => {
  const filePath = path.join(userDataDir, FEATURES_FILE);
  let off = readFile(filePath);
  const listeners = new Set<
    (next: TFeaturesOff, before: TFeaturesOff) => void
  >();

  const change = (next: TFeaturesOff) => {
    if (sameFeaturesOff(next, off)) {
      return;
    }
    const before = off;
    off = next;
    try {
      fs.mkdirSync(userDataDir, { recursive: true });
      writeFileAtomically(filePath, JSON.stringify({ off: next }));
    } catch (error) {
      // Kept for this run: the parts still stop and start, and only the
      // next launch would not remember it.
      logger.error('Could not save which parts of FluidEQ are off', error);
    }
    listeners.forEach((listener) => {
      try {
        listener(next, before);
      } catch (error) {
        logger.error('A part could not follow its switch', error);
      }
    });
  };

  ipcMain.handle(FEATURES_GET_CHANNEL, (): TFeaturesOff => off);
  ipcMain.handle(
    FEATURES_SET_CHANNEL,
    (_event, value: unknown): TFeaturesOff => {
      change(readFeaturesOff(value));
      return off;
    },
  );

  return {
    off: () => off,
    isOn: (feature) => !off.includes(feature),
    onChange: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    reset: () => change([]),
    dispose: () => {
      ipcMain.removeHandler(FEATURES_GET_CHANNEL);
      ipcMain.removeHandler(FEATURES_SET_CHANNEL);
      listeners.clear();
    },
  };
};

/** Whether one part was just switched on or off, from a change. */
export const turned = (
  feature: TFeature,
  off: TFeaturesOff,
  before: TFeaturesOff,
): 'on' | 'off' | undefined => {
  const isOff = off.includes(feature);
  if (isOff === before.includes(feature)) {
    return undefined;
  }
  return isOff ? 'off' : 'on';
};
