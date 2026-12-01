/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A signed release signs the NSIS plug-ins in electron-builder's cache
 * before the installer is packed (.erb/scripts/sign-nsis-plugins.ts).
 *
 * 2.6.0 was first built from a cache nobody had signed: the installer loads
 * those plug-ins from %TEMP%, and with Smart App Control on Windows refused
 * them and the install ended with a shortcut and no app. What is picked as a
 * plug-in, what is skipped, and when the build stops are held here, with the
 * signing call itself replaced.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

import { IAuthenticode } from '../../../../.erb/scripts/sign-engine';
import {
  describePluginReport,
  electronBuilderCacheRoot,
  ensureNsisPluginsSigned,
  IPluginReport,
  IPluginSigner,
  isNsisPlugin,
  nsisPluginsIn,
  signNsisPlugins,
} from '../../../../.erb/scripts/sign-nsis-plugins';

const PUBLISHER = 'Ivan Carmenates Garcia';
const OURS: IAuthenticode = { status: 'Valid', subject: `CN=${PUBLISHER}` };
const UNSIGNED: IAuthenticode = { status: 'NotSigned', subject: '' };

describe('where the cache is', () => {
  it('is electron-builder’s default under the local app data', () => {
    expect(
      electronBuilderCacheRoot(
        { LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local', USERNAME: 'me' },
        'C:\\Temp',
      ),
    ).toBe('C:\\Users\\me\\AppData\\Local\\electron-builder\\Cache');
  });

  it('follows ELECTRON_BUILDER_CACHE when it is an absolute path', () => {
    expect(
      electronBuilderCacheRoot(
        {
          ELECTRON_BUILDER_CACHE: ' D:\\eb-cache ',
          LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local',
        },
        'C:\\Temp',
      ),
    ).toBe('D:\\eb-cache');
  });

  it('ignores a relative ELECTRON_BUILDER_CACHE, as electron-builder does', () => {
    expect(
      electronBuilderCacheRoot(
        {
          ELECTRON_BUILDER_CACHE: 'eb-cache',
          LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local',
        },
        'C:\\Temp',
      ),
    ).toBe('C:\\Users\\me\\AppData\\Local\\electron-builder\\Cache');
  });

  it('is in the temporary folder for the system account or no app data', () => {
    expect(
      electronBuilderCacheRoot(
        { LOCALAPPDATA: 'C:\\Users\\me\\AppData\\Local', USERNAME: 'SYSTEM' },
        'C:\\Temp',
      ),
    ).toBe('C:\\Temp\\electron-builder-cache');
    expect(
      electronBuilderCacheRoot(
        {
          LOCALAPPDATA:
            'C:\\Windows\\System32\\config\\systemprofile\\AppData\\Local',
        },
        'C:\\Temp',
      ),
    ).toBe('C:\\Temp\\electron-builder-cache');
    expect(electronBuilderCacheRoot({}, 'C:\\Temp')).toBe(
      'C:\\Temp\\electron-builder-cache',
    );
  });
});

describe('what counts as an NSIS plug-in', () => {
  it.each([
    'nsis-3.0.4.1\\nsis-3.0.4.1-1mx3n\\Plugins\\x86-unicode\\System.dll',
    'nsis-3.0.4.1\\nsis-3.0.4.1-1mx3n\\Plugins\\x86-ansi\\nsDialogs.dll',
    'nsis-resources-3.4.1\\nsis-resources-3.4.1-2jx2y\\plugins\\x86-unicode\\StdUtils.dll',
    'nsis-resources-3.4.1/nsis-resources-3.4.1-2jx2y/plugins/x64-unicode/WinShell.DLL',
  ])('takes %s', (file) => {
    expect(isNsisPlugin(file)).toBe(true);
  });

  it.each([
    // makensis's own library: runs here while the installer is made.
    'nsis-3.0.4.1\\nsis-3.0.4.1-1mx3n\\Bin\\zlib1.dll',
    // Another toolset's DLLs, never inside an installer.
    'winCodeSign-2.6.0\\winCodeSign-2.6.0-5puky\\windows-10\\x64\\signtool.dll',
    'win-codesign@1.1.0\\plugins\\x64\\mssign32.dll',
    // Not a library.
    'nsis-resources-3.4.1\\nsis-resources-3.4.1-2jx2y\\plugins\\x86-unicode\\readme.txt',
    // A DLL beside the plug-ins folders rather than in one.
    'nsis-3.0.4.1\\nsis-3.0.4.1-1mx3n\\System.dll',
    // A folder merely named like one.
    'nsis-3.0.4.1\\nsis-3.0.4.1-1mx3n\\Plugins-old\\x86-unicode\\System.dll',
    'downloads\\nsis-3.0.4.1\\Plugins\\x86-unicode\\System.dll',
  ])('leaves %s', (file) => {
    expect(isNsisPlugin(file)).toBe(false);
  });
});

describe('finding the plug-ins in the cache', () => {
  let cache: string;
  let outside: string;
  const put = (relative: string) => {
    const file = path.join(cache, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'MZ');
    return file;
  };

  beforeEach(() => {
    cache = fs.mkdtempSync(path.join(os.tmpdir(), 'nsis-cache-'));
    outside = fs.mkdtempSync(path.join(os.tmpdir(), 'nsis-outside-'));
  });
  afterEach(() => {
    fs.rmSync(cache, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  });

  it('lists every plug-in of both NSIS downloads and nothing else', () => {
    const plugins = [
      put('nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/Plugins/x86-unicode/System.dll'),
      put('nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/Plugins/x86-ansi/System.dll'),
      put(
        'nsis-resources-3.4.1/nsis-resources-3.4.1-2jx2y/plugins/x86-unicode/StdUtils.dll',
      ),
    ];
    put('nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/Bin/zlib1.dll');
    put('winCodeSign-2.6.0/winCodeSign-2.6.0-5puky/windows-10/x64/a.dll');
    put('downloads/abc123');
    expect(nsisPluginsIn(cache).sort()).toEqual(plugins.sort());
  });

  it('never follows a link out of the cache', () => {
    const plugin = put(
      'nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/Plugins/x86-unicode/System.dll',
    );
    fs.writeFileSync(path.join(outside, 'Elsewhere.dll'), 'MZ');
    fs.symlinkSync(
      outside,
      path.join(cache, 'nsis-3.0.4.1/nsis-3.0.4.1-1mx3n/Plugins/linked'),
      'junction',
    );
    expect(nsisPluginsIn(cache)).toEqual([plugin]);
  });

  it('finds none where there is no cache yet', () => {
    expect(nsisPluginsIn(path.join(cache, 'never-made'))).toEqual([]);
  });
});

/** A signer over a map of signatures; signing makes a file ours. */
const fakeSigner = (
  signatures: Record<string, IAuthenticode>,
  { signingWorks = true } = {},
) => {
  const signer = {
    read: jest.fn((files: string[]) =>
      files.map((file) => signatures[file] ?? UNSIGNED),
    ),
    prepare: jest.fn(),
    sign: jest.fn((file: string) => {
      if (signingWorks) {
        signatures[file] = OURS;
      }
    }),
  };
  return signer satisfies IPluginSigner;
};

describe('signing the plug-ins', () => {
  it('signs only what is not the publisher’s, preparing the module once', () => {
    const signer = fakeSigner({
      'a.dll': OURS,
      'b.dll': UNSIGNED,
      // Signed, but by somebody else: not what this release vouches for.
      'c.dll': { status: 'Valid', subject: 'CN=Somebody Else' },
      'd.dll': { status: 'HashMismatch', subject: `CN=${PUBLISHER}` },
    });
    expect(
      signNsisPlugins(['a.dll', 'b.dll', 'c.dll', 'd.dll'], PUBLISHER, signer),
    ).toEqual({ found: 4, signedNow: 3 });
    expect(signer.sign.mock.calls.map(([file]) => file)).toEqual([
      'b.dll',
      'c.dll',
      'd.dll',
    ]);
    expect(signer.prepare).toHaveBeenCalledTimes(1);
    expect(signer.prepare.mock.invocationCallOrder[0]).toBeLessThan(
      signer.sign.mock.invocationCallOrder[0],
    );
  });

  it('touches nothing when every plug-in is already signed', () => {
    // The cache is shared: FluidWallpapers' build may have signed it first.
    const signer = fakeSigner({ 'a.dll': OURS, 'b.dll': OURS });
    expect(signNsisPlugins(['a.dll', 'b.dll'], PUBLISHER, signer)).toEqual({
      found: 2,
      signedNow: 0,
    });
    expect(signer.prepare).not.toHaveBeenCalled();
    expect(signer.sign).not.toHaveBeenCalled();
  });

  it('stops the build, naming the plug-in, when one is still unsigned', () => {
    const signer = fakeSigner(
      { 'a.dll': OURS, 'b.dll': UNSIGNED },
      { signingWorks: false },
    );
    expect(() =>
      signNsisPlugins(['a.dll', 'b.dll'], PUBLISHER, signer),
    ).toThrow(
      /left without the signature of "Ivan Carmenates Garcia":\n {2}- b\.dll$/,
    );
  });

  it('reads every plug-in again after signing, not only those it signed', () => {
    const signer = fakeSigner({ 'a.dll': OURS, 'b.dll': UNSIGNED });
    signNsisPlugins(['a.dll', 'b.dll'], PUBLISHER, signer);
    expect(signer.read.mock.calls).toEqual([
      [['a.dll', 'b.dll']],
      [['a.dll', 'b.dll']],
    ]);
  });

  it('says how many there are and how many were signed now', () => {
    expect(describePluginReport({ found: 53, signedNow: 51 }, PUBLISHER)).toBe(
      'NSIS plug-ins: all 53 signed by "Ivan Carmenates Garcia" (51 signed now).',
    );
  });
});

describe('a machine with no cache yet', () => {
  const REPORT: IPluginReport = { found: 2, signedNow: 2 };

  it('signs without building when the cache has plug-ins', () => {
    const build = jest.fn(() => true);
    const sign = jest.fn(() => REPORT);
    expect(
      ensureNsisPluginsSigned(
        'C:\\cache',
        () => ['a.dll', 'b.dll'],
        build,
        sign,
      ),
    ).toBe(REPORT);
    expect(build).not.toHaveBeenCalled();
    expect(sign).toHaveBeenCalledWith(['a.dll', 'b.dll']);
  });

  it('builds once to fetch them, then signs what the build left', () => {
    const steps: string[] = [];
    let fetched = false;
    const report = ensureNsisPluginsSigned(
      'C:\\cache',
      (root) => {
        steps.push(`find ${root}`);
        return fetched ? ['a.dll'] : [];
      },
      () => {
        steps.push('build');
        fetched = true;
        return true;
      },
      (plugins) => {
        steps.push(`sign ${plugins.join(',')}`);
        return REPORT;
      },
    );
    expect(report).toBe(REPORT);
    expect(steps).toEqual([
      'find C:\\cache',
      'build',
      'find C:\\cache',
      'sign a.dll',
    ]);
  });

  it('stops when the build that fetches NSIS fails', () => {
    const sign = jest.fn(() => REPORT);
    expect(() =>
      ensureNsisPluginsSigned(
        'C:\\cache',
        () => [],
        () => false,
        sign,
      ),
    ).toThrow(/fetches NSIS .* failed/);
    expect(sign).not.toHaveBeenCalled();
  });

  it('stops when even a build leaves no plug-in to sign', () => {
    const build = jest.fn(() => true);
    const sign = jest.fn(() => REPORT);
    expect(() =>
      ensureNsisPluginsSigned('C:\\cache', () => [], build, sign),
    ).toThrow(/No NSIS plug-ins in C:\\cache/);
    expect(build).toHaveBeenCalledTimes(1);
    expect(sign).not.toHaveBeenCalled();
  });
});
