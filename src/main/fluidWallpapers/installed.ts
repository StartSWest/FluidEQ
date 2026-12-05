/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { existsSync } from 'node:fs';
import { join } from 'node:path';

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
const ERROR_FILE_NOT_FOUND = 2;
const ERROR_MORE_DATA = 234;
/** `HKEY_CURRENT_USER`, `(HKEY)(ULONG_PTR)(LONG)0x80000001`: sign-extended. */
const HKEY_CURRENT_USER = -2_147_483_647;
const RRF_RT_REG_SZ = 0x2;
const UNINSTALL = 'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\';
/** Longer than any folder Windows lets an installer register. */
const MAX_LOCATION_BYTES = 65_536;

type TGetPackagesByPackageFamily = (
  family: string,
  count: number[],
  names: null,
  bufferLength: number[],
  buffer: null,
) => number;

type TRegGetValue = (
  key: number,
  subKey: string,
  value: string,
  flags: number,
  type: null,
  data: Buffer | null,
  bytes: number[],
) => number;

/** A native dependency, external to webpack, loaded on Windows on first use. */
const loadKoffi = () =>
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
  require('koffi') as typeof import('koffi');

const system32 = () =>
  join(process.env.SystemRoot ?? 'C:\\Windows', 'System32');

/**
 * One string value under HKCU, through advapi32's `RegGetValueW`; undefined
 * where the key or the value is not there. Throws when Windows cannot say.
 */
export const bindUserRegistry = (): ((
  subKey: string,
  value: string,
) => string | undefined) => {
  const koffi = loadKoffi();
  const advapi32 = koffi.load(join(system32(), 'advapi32.dll'));
  const regGetValue = advapi32.func(
    'long __stdcall RegGetValueW(intptr_t key, str16 subKey, str16 value, uint32_t flags, void *type, void *data, _Inout_ uint32_t *bytes)',
  ) as TRegGetValue;
  return (subKey, value) => {
    const size = [0];
    const first = regGetValue(
      HKEY_CURRENT_USER,
      subKey,
      value,
      RRF_RT_REG_SZ,
      null,
      null,
      size,
    );
    if (first === ERROR_FILE_NOT_FOUND) {
      return undefined;
    }
    const bytes = size[0] ?? 0;
    if (
      (first !== ERROR_SUCCESS && first !== ERROR_MORE_DATA) ||
      bytes <= 0 ||
      bytes > MAX_LOCATION_BYTES
    ) {
      throw new Error(`RegGetValueW answered ${first}`);
    }
    const data = Buffer.alloc(bytes);
    const read = [bytes];
    const second = regGetValue(
      HKEY_CURRENT_USER,
      subKey,
      value,
      RRF_RT_REG_SZ,
      null,
      data,
      read,
    );
    if (second !== ERROR_SUCCESS) {
      throw new Error(`RegGetValueW answered ${second}`);
    }
    // UTF-16 with its terminating NUL, which no folder holds.
    return data
      .subarray(0, read[0] ?? 0)
      .toString('utf16le')
      .replace(/\0+$/, '');
  };
};

/** kernel32's package read and the registry, through koffi. */
export const bindInstallCalls = (): IInstallCalls => {
  const koffi = loadKoffi();
  const kernel32 = koffi.load(join(system32(), 'kernel32.dll'));
  const getPackages = kernel32.func(
    'long __stdcall GetPackagesByPackageFamily(str16 family, _Inout_ uint32_t *count, void *names, _Inout_ uint32_t *bufferLength, void *buffer)',
  ) as TGetPackagesByPackageFamily;
  const userString = bindUserRegistry();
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
      userString(`${UNINSTALL}${key}`, 'InstallLocation'),
    exists: existsSync,
  };
};
