/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { execFileSync } from 'node:child_process';

/**
 * FluidEQ's reads of the registry, without the VBScript that Windows is
 * dropping: the real ones held to PowerShell's own answers, and the answers
 * this machine cannot be made to give through a stand-in for advapi32.
 */

type TReader = typeof import('../../../main/windowsRegistry');

/**
 * A reader that has bound nothing yet. Not `isolateModules`: it asks for koffi
 * at its first question, which comes after that has ended.
 */
const load = (): TReader => {
  jest.resetModules();
  // eslint-disable-next-line global-require, @typescript-eslint/no-require-imports -- a fresh one for each case
  return require('../../../main/windowsRegistry') as TReader;
};

afterEach(() => {
  jest.dontMock('koffi');
});

const onWindows = process.platform === 'win32' ? describe : describe.skip;

onWindows('the real registry', () => {
  const PROFILES =
    'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\ProfileList';
  const VERSION = 'SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion';

  it('answers as PowerShell does, and nothing where nothing is', () => {
    const { hasRegistryKey, readRegistryNumber, readRegistryText } = load();
    const [profiles, build, major] = execFileSync(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `(Get-ItemProperty 'HKLM:\\${PROFILES}').ProfilesDirectory; ` +
          `$v = Get-ItemProperty 'HKLM:\\${VERSION}'; ` +
          '$v.CurrentBuild; $v.CurrentMajorVersionNumber',
      ],
      { encoding: 'utf8', windowsHide: true },
    )
      .trim()
      .split(/\r?\n/);

    // Written as `%SystemDrive%\Users`: its variable is expanded, and what
    // the expansion left behind the text is not part of it.
    expect(readRegistryText('HKLM', PROFILES, 'ProfilesDirectory')).toBe(
      profiles,
    );
    expect(readRegistryText('HKLM', VERSION, 'CurrentBuild')).toBe(build);
    expect(
      readRegistryNumber('HKLM', VERSION, 'CurrentMajorVersionNumber'),
    ).toBe(Number(major));
    expect(hasRegistryKey('HKLM', VERSION)).toBe(true);

    // A value of the other kind, a value and a key nobody writes.
    expect(readRegistryNumber('HKLM', VERSION, 'CurrentBuild')).toBeUndefined();
    expect(
      readRegistryText('HKLM', VERSION, 'CurrentMajorVersionNumber'),
    ).toBeUndefined();
    expect(readRegistryText('HKLM', VERSION, 'FluidEQNone')).toBeUndefined();
    expect(
      readRegistryText('HKLM', 'SOFTWARE\\FluidEQNoSuchKey', 'Any'),
    ).toBeUndefined();
    expect(hasRegistryKey('HKLM', 'SOFTWARE\\FluidEQNoSuchKey')).toBe(false);
  });
});

describe('what Windows may also answer', () => {
  /** advapi32 with one text in it, or one status for everything. */
  const withAdvapi32 = (texts: string[], status = 0) => {
    let asked = 0;
    const closeKey = jest.fn(() => 0);
    const getValue = (...args: unknown[]) => {
      const data = args[5] as Buffer | null;
      const bytes = args[6] as number[];
      const text = Buffer.from(
        `${texts[Math.min(asked, texts.length - 1)] ?? ''}\0`,
        'utf16le',
      );
      asked += 1;
      if (status !== 0) {
        return status;
      }
      bytes[0] = text.length;
      if (data === null) {
        return 0;
      }
      if (data.length < text.length) {
        return 234;
      }
      text.copy(data);
      return 0;
    };
    jest.doMock('koffi', () => ({
      load: () => ({
        func: (signature: string) => {
          if (signature.includes('RegGetValueW')) {
            return getValue;
          }
          return signature.includes('RegOpenKeyExW') ? () => status : closeKey;
        },
      }),
    }));
    return { reader: load(), closeKey };
  };

  it('reads a text that grew between its size and itself', () => {
    const { reader } = withAdvapi32(['C:\\a', 'C:\\均衡器\\config']);
    expect(reader.readRegistryText('HKLM', 'k', 'v')).toBe(
      'C:\\均衡器\\config',
    );
  });

  it('gives up on a text no path could be', () => {
    const { reader } = withAdvapi32(['x'.repeat(40_000)]);
    expect(() => reader.readRegistryText('HKLM', 'k', 'v')).toThrow(
      'v in HKLM',
    );
  });

  it('counts a key that refuses as there, and never invents an answer', () => {
    const refused = withAdvapi32([''], 5).reader;
    expect(refused.hasRegistryKey('HKLM', 'k')).toBe(true);
    expect(() => refused.readRegistryText('HKLM', 'k', 'v')).toThrow(
      'answered 5',
    );
    expect(() => refused.readRegistryNumber('HKLM', 'k', 'v')).toThrow(
      'answered 5',
    );

    const broken = withAdvapi32([''], 1009).reader;
    expect(() => broken.hasRegistryKey('HKLM', 'k')).toThrow('answered 1009');
    expect(withAdvapi32([''], 2).reader.hasRegistryKey('HKLM', 'k')).toBe(
      false,
    );
  });

  it('closes the key it opened, and nothing it did not', () => {
    const open = withAdvapi32(['']);
    expect(open.reader.hasRegistryKey('HKLM', 'k')).toBe(true);
    expect(open.closeKey).toHaveBeenCalledTimes(1);
    const refused = withAdvapi32([''], 5);
    refused.reader.hasRegistryKey('HKLM', 'k');
    expect(refused.closeKey).not.toHaveBeenCalled();
  });
});
