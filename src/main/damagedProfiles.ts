/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import fs from 'fs';
import path from 'path';
import log from 'electron-log';
import type { IDeviceProfileSettings } from '../common/constants';
import { fetchPresetBaseline, savePreset } from './flush';

/**
 * Whether a profile's file is there and holds no profile at all, as a power
 * cut leaves one: its full length in zeros, or half of it. Not one another
 * program holds, nor one a newer FluidEQ wrote: both are whole.
 */
const isDamaged = (file: string): boolean => {
  let text: string;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch {
    return false;
  }
  try {
    JSON.parse(text);
    return false;
  } catch {
    return true;
  }
};

/**
 * Every output whose profile is damaged, given the copy its member saved
 * last. Such an output opened flat, and the first change made on it was
 * saved over the only file with its name, with the saved copy beside it all
 * along. An automatic profile has no saved copy and is left as it is.
 *
 * At launch, before anything reads a profile. Returns the names put back.
 */
const restoreDamagedProfiles = (
  settings: IDeviceProfileSettings,
  presetDirForDevice: (deviceId: string) => string,
  baselineDirForDevice: (deviceId: string) => string,
): string[] =>
  Object.values(settings.assignments).flatMap(
    ({ deviceId, deviceName, presetName }) => {
      if (!deviceId) {
        return [];
      }
      const dir = presetDirForDevice(deviceId);
      if (!isDamaged(path.join(dir, presetName))) {
        return [];
      }
      const kept = fetchPresetBaseline(
        presetName,
        baselineDirForDevice(deviceId),
      );
      if (!kept) {
        return [];
      }
      savePreset(presetName, kept, dir, 'profile-recovered');
      log.info(
        `The profile "${presetName}" of "${deviceName}" was damaged; the copy saved last is back`,
      );
      return [presetName];
    },
  );

export default restoreDamagedProfiles;
