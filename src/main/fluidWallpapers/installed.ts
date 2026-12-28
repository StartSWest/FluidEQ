/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readRegistryText } from '../windowsRegistry';

/**
 * FluidWallpapers' MSIX package families, the Store build's identity: the
 * family named in its Partner Center reservation.
 */
const FLUIDWALLPAPERS_PACKAGE_FAMILIES: readonly string[] = [
  'IvancoSoftware.FluidWallpapers_dpk554y3nhdzw',
];

/**
 * FluidWallpapers' uninstall registrations under
 * `HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\`, for a build
 * installed without MSIX: the download from fluidwallpapers.com, whose
 * installer's key is its electron-builder `nsis.guid`.
 */
const FLUIDWALLPAPERS_UNINSTALL_KEYS: readonly string[] = [
  'c05ffc04-bb3c-5a87-93c2-ec033892fed7',
];

/**
 * Whether FluidWallpapers is installed for this user, so the places that
 * send a member there for desktop wallpapers offer to open it rather than to
 * download it.
 *
 * Two documented Windows reads, no process and no network:
 * - an MSIX of FluidWallpapers (the Store build): `GetPackagesByPackageFamily`
 *   for one of its package families, asked with no buffer, which answers
 *   `ERROR_INSUFFICIENT_BUFFER` and a count when it is installed and
 *   `ERROR_SUCCESS` with none when it is not;
 * - a build installed without MSIX: its uninstall registration's
 *   `InstallLocation` under HKCU, with `FluidWallpapers.exe` in it.
 *
 * Nothing found is opened, run or loaded. An unpackaged FluidEQ (`pnpm dev`)
 * takes FluidWallpapers as installed, so the two can be built together from
 * source; a packaged one never does.
 */

/** The native reads the check needs. */
export interface IInstallCalls {
  /** How many packages of `family` this user has; throws when Windows cannot say. */
  packagesOf(family: string): number;
  /** `InstallLocation` of the HKCU uninstall registration `key`, if any. */
  installLocation(key: string): string | undefined;
  exists(path: string): boolean;
}

export interface IInstalledCheckDeps {
  /** Bound on the first ask, on Windows only. */
  bind: () => IInstallCalls;
  /** `!app.isPackaged`: built from source, FluidWallpapers counts as here. */
  development: boolean;
  families?: readonly string[];
  uninstallKeys?: readonly string[];
  logger?: { warn(message: string): void };
}

/** FluidWallpapers' own executable, beside its uninstall registration's folder. */
const EXECUTABLE = 'FluidWallpapers.exe';

export const createInstalledCheck = ({
  bind,
  development,
  families = FLUIDWALLPAPERS_PACKAGE_FAMILIES,
  uninstallKeys = FLUIDWALLPAPERS_UNINSTALL_KEYS,
  logger = console,
}: IInstalledCheckDeps): (() => boolean) => {
  let calls: IInstallCalls | undefined;
  const warned = new Set<string>();
  /** One read that failed says so once, and counts as nothing found. */
  const tryRead = <T>(what: string, read: () => T, none: T): T => {
    try {
      return read();
    } catch (error) {
      if (!warned.has(what)) {
        warned.add(what);
        logger.warn(
          `FluidWallpapers' ${what} could not be read (${String(error)})`,
        );
      }
      return none;
    }
  };
  return () => {
    if (development) {
      return true;
    }
    if (families.length === 0 && uninstallKeys.length === 0) {
      return false;
    }
    const native = tryRead(
      'install check',
      () => {
        calls ??= bind();
        return calls;
      },
      undefined,
    );
    if (!native) {
      return false;
    }
    return (
      families.some(
        (family) => tryRead('package', () => native.packagesOf(family), 0) > 0,
      ) ||
      uninstallKeys.some((key) => {
        const folder = tryRead(
          'uninstall registration',
          () => native.installLocation(key),
          undefined,
        );
        return (
          folder !== undefined &&
          folder.length > 0 &&
          tryRead(
            'folder',
            () => native.exists(join(folder, EXECUTABLE)),
            false,
          )
        );
      })
    );
  };
};

const ERROR_SUCCESS = 0;
const ERROR_INSUFFICIENT_BUFFER = 122;
const UNINSTALL = 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\';

type TGetPackagesByPackageFamily = (
  family: string,
  count: number[],
  names: null,
  bufferLength: number[],
  buffer: null,
) => number;

/** A native dependency, external to webpack, loaded on Windows on first use. */
const loadKoffi = () =>
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
  require('koffi') as typeof import('koffi');

const system32 = () =>
  join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

/** kernel32's package read and the registry, through koffi. */
export const bindInstallCalls = (): IInstallCalls => {
  const koffi = loadKoffi();
  const kernel32 = koffi.load(join(system32(), 'kernel32.dll'));
  const getPackages = kernel32.func(
    'long __stdcall GetPackagesByPackageFamily(str16 family, _Inout_ uint32_t *count, void *names, _Inout_ uint32_t *bufferLength, void *buffer)',
  ) as TGetPackagesByPackageFamily;
  return {
    packagesOf: (family) => {
      const count = [0];
      const status = getPackages(family, count, null, [0], null);
      if (status === ERROR_SUCCESS || status === ERROR_INSUFFICIENT_BUFFER) {
        return count[0] ?? 0;
      }
      throw new Error(`GetPackagesByPackageFamily answered ${status}`);
    },
    installLocation: (key) =>
      readRegistryText('HKCU', `${UNINSTALL}${key}`, 'InstallLocation'),
    exists: existsSync,
  };
};
