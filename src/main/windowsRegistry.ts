/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import path from 'path';

/**
 * Read-only questions to the Windows registry, asked of advapi32 in this
 * process.
 *
 * No program is started for them. The `regedit` package this replaced ran
 * `cscript.exe` on a VBScript file, and VBScript is an optional part of
 * Windows that Microsoft is removing: without it every question failed, and
 * an installed Equalizer APO was not seen. `reg.exe` would be there, but it
 * prints in the console's code page, which turns a folder named outside it
 * into question marks. The wide functions answer in UTF-16 whatever language
 * Windows is in, and a read costs about 30 microseconds.
 *
 * A path is seen as this 64-bit process sees it, so what a 32-bit program
 * wrote is under `SOFTWARE\Wow6432Node`.
 */

/** The predefined handles: `(HKEY)(ULONG_PTR)(LONG)0x8000000n`, sign-extended. */
const HIVES = {
  HKCU: -2_147_483_647,
  HKLM: -2_147_483_646,
} as const;

export type TRegistryHive = keyof typeof HIVES;

const ERROR_SUCCESS = 0;
const ERROR_FILE_NOT_FOUND = 2;
const ERROR_PATH_NOT_FOUND = 3;
const ERROR_ACCESS_DENIED = 5;
const ERROR_MORE_DATA = 234;
/** The value is there and holds another kind of data than the one asked for. */
const ERROR_UNSUPPORTED_TYPE = 1630;

const KEY_READ = 0x20019;
/** Text, a `REG_EXPAND_SZ` included, whose variables Windows then expands. */
const RRF_RT_REG_SZ = 0x2;
const RRF_RT_REG_DWORD = 0x10;

/** Far longer than any path; what asks for more is not one. */
const MAX_TEXT_BYTES = 65_536;

type TOpenKey = (
  hive: number,
  subKey: string,
  options: number,
  access: number,
  key: (number | bigint)[],
) => number;

type TCloseKey = (key: number | bigint) => number;

type TGetValue = (
  hive: number,
  subKey: string,
  value: string,
  flags: number,
  type: null,
  data: Buffer | null,
  bytes: number[],
) => number;

interface IRegistryCalls {
  openKey: TOpenKey;
  closeKey: TCloseKey;
  getValue: TGetValue;
}

let calls: IRegistryCalls | undefined;

const bindCalls = (): IRegistryCalls => {
  if (!calls) {
    // A native dependency, external to webpack and loaded only on Windows.
    // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports
    const koffi = require('koffi') as typeof import('koffi');
    const advapi32 = koffi.load(
      path.join(
        process.env.SystemRoot || 'C:\\Windows',
        'System32',
        'advapi32.dll',
      ),
    );
    calls = {
      openKey: advapi32.func(
        'long __stdcall RegOpenKeyExW(intptr_t key, str16 subKey, uint32_t options, uint32_t access, _Out_ intptr_t *result)',
      ) as TOpenKey,
      closeKey: advapi32.func(
        'long __stdcall RegCloseKey(intptr_t key)',
      ) as TCloseKey,
      getValue: advapi32.func(
        'long __stdcall RegGetValueW(intptr_t key, str16 subKey, str16 value, uint32_t flags, void *type, void *data, _Inout_ uint32_t *bytes)',
      ) as TGetValue,
    };
  }
  return calls;
};

const isAbsent = (status: number) =>
  status === ERROR_FILE_NOT_FOUND || status === ERROR_PATH_NOT_FOUND;

/**
 * Whether a key is there. One that refuses to be opened is there too. Throws
 * when Windows cannot say.
 */
export const hasRegistryKey = (
  hive: TRegistryHive,
  subKey: string,
): boolean => {
  const { openKey, closeKey } = bindCalls();
  const opened: (number | bigint)[] = [0];
  const status = openKey(HIVES[hive], subKey, 0, KEY_READ, opened);
  if (status === ERROR_SUCCESS) {
    closeKey(opened[0] ?? 0);
    return true;
  }
  if (isAbsent(status)) {
    return false;
  }
  if (status === ERROR_ACCESS_DENIED) {
    return true;
  }
  throw new Error(`RegOpenKeyExW answered ${status} for ${hive}\\${subKey}`);
};

/**
 * One text value with its variables expanded; undefined where the key or the
 * value is not there, or holds something else than text. Throws when Windows
 * cannot say.
 */
export const readRegistryText = (
  hive: TRegistryHive,
  subKey: string,
  value: string,
): string | undefined => {
  const { getValue } = bindCalls();
  let data: Buffer | null = null;
  const bytes = [0];
  let status = getValue(
    HIVES[hive],
    subKey,
    value,
    RRF_RT_REG_SZ,
    null,
    data,
    bytes,
  );
  // Asked for its size first, and again with more room while it still does
  // not fit: a program may write a longer text between the two questions.
  while (
    (status === ERROR_SUCCESS && data === null) ||
    status === ERROR_MORE_DATA
  ) {
    const needed = bytes[0] ?? 0;
    if (needed > MAX_TEXT_BYTES || (data !== null && needed <= data.length)) {
      break;
    }
    data = Buffer.alloc(needed);
    status = getValue(
      HIVES[hive],
      subKey,
      value,
      RRF_RT_REG_SZ,
      null,
      data,
      bytes,
    );
  }
  if (isAbsent(status) || status === ERROR_UNSUPPORTED_TYPE) {
    return undefined;
  }
  if (status !== ERROR_SUCCESS || data === null) {
    throw new Error(
      `RegGetValueW answered ${status} for ${value} in ${hive}\\${subKey}`,
    );
  }
  // To the first NUL, not the size it gives back: that counts the room the
  // variables were expanded in, and `%SystemDrive%\Users` comes back as
  // `C:\Users`, a NUL and what was left of the name behind it.
  const text = data.toString('utf16le');
  const end = text.indexOf('\0');
  return end === -1 ? text : text.slice(0, end);
};

/**
 * One 32-bit number, undefined where the key or the value is not there or
 * holds something else. Throws when Windows cannot say.
 */
export const readRegistryNumber = (
  hive: TRegistryHive,
  subKey: string,
  value: string,
): number | undefined => {
  const data = Buffer.alloc(4);
  const status = bindCalls().getValue(
    HIVES[hive],
    subKey,
    value,
    RRF_RT_REG_DWORD,
    null,
    data,
    [data.length],
  );
  if (status === ERROR_SUCCESS) {
    return data.readUInt32LE();
  }
  if (isAbsent(status) || status === ERROR_UNSUPPORTED_TYPE) {
    return undefined;
  }
  throw new Error(
    `RegGetValueW answered ${status} for ${value} in ${hive}\\${subKey}`,
  );
};
