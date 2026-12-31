/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { TAudioEngine } from '../common/audioEngine';
import {
  findLinuxEngineExecutable,
  linuxEngineConfigDir,
  linuxEngineRoot,
} from './linux/linuxEngineFiles';
import { isBesideCopy, leavesEngineAlone } from './besideCopy';
import {
  hasRegistryKey,
  readRegistryNumber,
  readRegistryText,
} from './windowsRegistry';

/** Equalizer APO's own entry in Windows' list of installed programs. */
const APO_UNINSTALL_KEY =
  'SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EqualizerAPO';

/** Its own key: as this 64-bit process sees it, then as a 32-bit setup writes it. */
const APO_KEYS = [
  'SOFTWARE\\EqualizerAPO',
  'SOFTWARE\\Wow6432Node\\EqualizerAPO',
] as const;

/**
 * Where Equalizer APO reads its config, as its own key says. A key that
 * cannot be read says nothing, and the other one is still asked.
 */
const findApoConfigDir = (): string | undefined => {
  const answers = APO_KEYS.map((key) => {
    try {
      return readRegistryText('HKLM', key, 'ConfigPath');
    } catch {
      return undefined;
    }
  });
  return answers.find(
    (configDir) => configDir !== undefined && configDir !== '',
  );
};

/**
 * Asked of the registry every time, before each EQ write included: it is a
 * read of some microseconds, and an install or an uninstall made while the
 * app runs is heard on the next question.
 */
export const isEqualizerAPOInstalled = async (): Promise<boolean> =>
  process.platform === 'win32'
    ? hasRegistryKey('HKLM', APO_UNINSTALL_KEY)
    : // Linux has its own engine and no Equalizer APO to offer.
      process.platform !== 'linux';

/**
 * `%ProgramData%\FluidEQ\engine\config` — the FluidEQ Engine DLL watches this
 * directory directly, the same way Equalizer APO watches its own. Nothing
 * installs it into the registry, so this is a plain, computed path rather
 * than a lookup.
 */
export const getFluidEngineConfigDir = (): string =>
  leavesEngineAlone()
    ? // Where no engine reads: see `besideCopy.ts`.
      path.join(app.getPath('userData'), 'beside-engine', 'config')
    : path.join(getFluidEngineRoot(), 'config');

/**
 * `%ProgramData%\FluidEQ\engine`, where the engine writes its statuses and
 * its log. Always the real one: a copy run beside the FluidEQ in use reads
 * what the engine says like any other, and writes nothing there. On Linux
 * it is the user's own engine folder (`linux/linuxEngineFiles.ts`).
 */
export const getFluidEngineRoot = (): string =>
  process.platform === 'linux'
    ? linuxEngineRoot()
    : path.join(
        process.env.ProgramData ?? 'C:\\ProgramData',
        'FluidEQ',
        'engine',
      );

export const getFluidEngineDllPath = (): string =>
  path.join(
    process.env.ProgramFiles ?? 'C:\\Program Files',
    'FluidEQ Engine',
    'FluidEQ-Engine.dll',
  );

/**
 * What the helper's `status` last said about the effect being registered
 * with Windows, or nothing until it has been asked.
 *
 * The DLL on disk is not the whole of "installed": the first machine this
 * ran on had the DLL, the class registration and every output attached, and
 * no audio-engine record — so audiodg.exe never loaded it. The DLL check
 * said installed, the helper said not, and the app offered nothing because
 * the two disagreed. The helper is the authority; this remembers its answer
 * between reads, because a process spawn on every slider move is not.
 */
let fluidEngineRegistered: boolean | undefined;

export const noteFluidEngineRegistered = (registered: boolean): void => {
  fluidEngineRegistered = registered;
};

export const isEngineInstalled = (engine: TAudioEngine): Promise<boolean> => {
  // Linux: the engine ships with the app; there is nothing to register.
  if (process.platform === 'linux') {
    return Promise.resolve(
      engine === 'fluid' && findLinuxEngineExecutable() !== undefined,
    );
  }
  return engine === 'apo'
    ? isEqualizerAPOInstalled()
    : Promise.resolve(
        fs.existsSync(getFluidEngineDllPath()) &&
          fluidEngineRegistered !== false,
      );
};

/**
 * A config directory is unusable to Equalizer APO's own reader unless
 * `config.txt` exists, so every code path that hands one out creates that
 * file first — empty, never overwritten once present, because a config.txt
 * an install already wrote (with a user's own other includes in it) must
 * survive untouched. `checkConfigFile`/`updateConfig` in `flush.ts` are what
 * add the `Include: fluideq.txt` line, once this file is known to exist.
 */
const ensureConfigDirWithEmptyConfigFile = (configDir: string): string => {
  fs.mkdirSync(configDir, { recursive: true });
  const configFile = path.join(configDir, 'config.txt');
  if (!fs.existsSync(configFile)) {
    fs.writeFileSync(configFile, '', 'utf8');
  }
  return configDir;
};

export const getConfigPath = async (engine: TAudioEngine): Promise<string> => {
  if (process.platform === 'linux') {
    // Whichever engine was recorded: Linux has only its own.
    return ensureConfigDirWithEmptyConfigFile(linuxEngineConfigDir());
  }
  if (process.platform !== 'win32') {
    // Neither engine is really installable off Windows: both resolve to the
    // same sandbox directory this always used, regardless of which engine was
    // chosen.
    return ensureConfigDirWithEmptyConfigFile(
      path.join(app.getPath('userData'), 'demo-equalizerapo'),
    );
  }

  if (engine === 'fluid') {
    // The engine's directory is never in the registry — see
    // `getFluidEngineConfigDir` — so no APO probe belongs on this path.
    return ensureConfigDirWithEmptyConfigFile(getFluidEngineConfigDir());
  }

  if (isBesideCopy()) {
    // Equalizer APO's real folder is the other copy's to write.
    return ensureConfigDirWithEmptyConfigFile(
      path.join(app.getPath('userData'), 'beside-apo'),
    );
  }

  if (!(await isEqualizerAPOInstalled())) {
    throw new Error('Equalizer APO not installed');
  }
  const configDir = findApoConfigDir();
  if (configDir === undefined) {
    throw new Error('Config path not found');
  }
  return configDir;
};

/**
 * `PKEY_AudioEndpoint_Disable_SysFx` in a capture endpoint's property store:
 * Windows' "Audio enhancements" switch for that mic. While it is 1 Windows
 * loads no effect there, so the engine is never created on the mic however it
 * is attached, and nothing about it says why.
 */
const MIC_EFFECTS_OFF_VALUE = '{1da5d803-d492-4edd-8c23-e0c0ffee7f0e},5';
const MIC_GUID_TEXT = /^\{[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}$/i;

/**
 * Whether Windows' audio enhancements are on for one microphone: true or
 * false as its own property says, undefined for a mic Windows no longer lists.
 * Absent means on, which is Windows' default. Rejects where the registry
 * refuses, which the Mic page hears as unknown.
 */
export const readMicEffectsEnabled = async (
  guid: string,
): Promise<boolean | undefined> => {
  if (process.platform !== 'win32' || !MIC_GUID_TEXT.test(guid)) {
    return undefined;
  }
  const registryKey = [
    'SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\MMDevices\\Audio\\Capture',
    guid.toLowerCase(),
    'Properties',
  ].join('\\');
  if (!hasRegistryKey('HKLM', registryKey)) {
    return undefined;
  }
  return readRegistryNumber('HKLM', registryKey, MIC_EFFECTS_OFF_VALUE) !== 1;
};
