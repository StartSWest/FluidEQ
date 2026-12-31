/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import {
  bindInstallCalls,
  createInstalledCheck,
  type IInstallCalls,
} from '../../../main/fluidWallpapers/installed';
import { readRegistryText } from '../../../main/windowsRegistry';

// FluidEQ looks for FluidWallpapers to say "Open FluidWallpapers" rather than
// "Get FluidWallpapers" where it sends a listener for desktop wallpapers: its
// MSIX package family, else its uninstall registration with its executable in
// place.

const quiet = { info: jest.fn(), warn: jest.fn(), error: jest.fn() };

const calls = (over: Partial<IInstallCalls> = {}): IInstallCalls => ({
  packagesOf: () => 0,
  installLocation: () => undefined,
  exists: () => false,
  ...over,
});

const check = (
  native: IInstallCalls,
  extra: Partial<Parameters<typeof createInstalledCheck>[0]> = {},
) =>
  createInstalledCheck({
    bind: () => native,
    development: false,
    families: ['Ivanco.FluidWallpapers_abc'],
    uninstallKeys: ['FluidWallpapers'],
    logger: quiet,
    ...extra,
  });

describe('whether FluidWallpapers is installed', () => {
  beforeEach(() => quiet.warn.mockClear());

  it('says no when no package and no registration answers', () => {
    expect(check(calls())()).toBe(false);
  });

  it('says yes for a package of its family', () => {
    const packagesOf = jest.fn((family: string) =>
      family === 'Ivanco.FluidWallpapers_abc' ? 1 : 0,
    );
    expect(check(calls({ packagesOf }))()).toBe(true);
  });

  it('takes a package read that fails as none, said once', () => {
    const fails = calls({
      packagesOf: () => {
        throw new Error('GetPackagesByPackageFamily answered 87');
      },
    });
    const installed = check(fails);
    expect(installed()).toBe(false);
    expect(installed()).toBe(false);
    expect(quiet.warn).toHaveBeenCalledTimes(1);
  });

  it('says no for a registration whose folder has no FluidWallpapers.exe', () => {
    const exists = jest.fn(() => false);
    const native = calls({ installLocation: () => 'C:\\Apps\\FW', exists });
    expect(check(native)()).toBe(false);
    expect(exists).toHaveBeenCalledWith(
      join('C:\\Apps\\FW', 'FluidWallpapers.exe'),
    );
  });

  it('says yes for a registration with FluidWallpapers.exe in its folder', () => {
    const native = calls({
      installLocation: (key) =>
        key === 'FluidWallpapers' ? 'C:\\Apps\\FW' : undefined,
      exists: (path) => path === join('C:\\Apps\\FW', 'FluidWallpapers.exe'),
    });
    expect(check(native)()).toBe(true);
  });

  it('never reads an empty folder as one', () => {
    const exists = jest.fn(() => true);
    expect(check(calls({ installLocation: () => '', exists }))()).toBe(false);
    expect(exists).not.toHaveBeenCalled();
  });

  it('takes FluidWallpapers as installed in a build from source, asking Windows nothing', () => {
    const bind = jest.fn(calls);
    const installed = createInstalledCheck({
      bind,
      development: true,
      logger: quiet,
    });
    expect(installed()).toBe(true);
    expect(bind).not.toHaveBeenCalled();
  });

  it('asks Windows nothing while there is nothing to look for', () => {
    const bind = jest.fn(calls);
    const installed = createInstalledCheck({
      bind,
      development: false,
      families: [],
      uninstallKeys: [],
      logger: quiet,
    });
    expect(installed()).toBe(false);
    expect(bind).not.toHaveBeenCalled();
  });

  it('binds the native reads once, on the first ask', () => {
    const bind = jest.fn(calls);
    const installed = createInstalledCheck({
      bind,
      development: false,
      families: ['Ivanco.FluidWallpapers_abc'],
      logger: quiet,
    });
    expect(bind).not.toHaveBeenCalled();
    installed();
    installed();
    expect(bind).toHaveBeenCalledTimes(1);
  });
});

// One real call of each read (U4): an unpackaged process asks for the
// current user with no prompt. Each is held to PowerShell's own answer for
// the same thing, so a signature that reads nothing fails beside one that
// reads something (a positive control for every "none").
const onWindows = process.platform === 'win32' ? describe : describe.skip;

const powershell = (script: string): string =>
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', script],
    { encoding: 'utf8', windowsHide: true },
  ).trim();

onWindows('the real Windows reads', () => {
  // Bound when the cases run, not when they are listed: a skipped block's
  // body is still read, and off Windows that loaded kernel32.dll and failed
  // the whole file, the cases above with it.
  let native: ReturnType<typeof bindInstallCalls>;
  beforeAll(() => {
    native = bindInstallCalls();
  });

  it('finds no package of a family nobody has', () => {
    expect(native.packagesOf('FluidEQ.NoSuchPackage_0000000000000')).toBe(0);
  });

  it("answers for a package this user has as Windows' own list does", () => {
    // A package every Windows 10 and 11 profile carries; if a machine lacks
    // it, PowerShell says so too and both answers agree on none.
    const family = 'Microsoft.Windows.ShellExperienceHost_cw5n1h2txyewy';
    const listed = powershell(
      `@(Get-AppxPackage | Where-Object PackageFamilyName -eq '${family}').Count`,
    );
    expect(native.packagesOf(family)).toBe(Number(listed));
  });

  it('finds no registration under a key nobody writes', () => {
    expect(
      native.installLocation('FluidEQ.NoSuchUninstallKey.Test'),
    ).toBeUndefined();
  });

  it('reads an HKCU string as the registry has it', () => {
    const read = (key: string, value: string) =>
      readRegistryText('HKCU', key, value);
    const expected = powershell(
      "(Get-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name Wallpaper).Wallpaper",
    );
    expect(read('Control Panel\\Desktop', 'Wallpaper')).toBe(expected);
    expect(
      read('Control Panel\\Desktop', 'FluidEQNoSuchValue'),
    ).toBeUndefined();
  });
});
