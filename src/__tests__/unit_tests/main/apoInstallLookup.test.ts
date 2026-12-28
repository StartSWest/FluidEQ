/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What FluidEQ makes of Windows' answers about Equalizer APO and about a
 * microphone's "Audio enhancements" switch. The answers themselves are
 * `windowsRegistry.test.ts`'s, against the real registry.
 */

const mockKeys = new Set<string>();
const mockValues = new Map<string, string | number>();
const mockRefused = new Set<string>();

const mockAsk = (hive: string, key: string) => {
  if (mockRefused.has(`${hive}\\${key}`)) {
    throw new Error('RegGetValueW answered 5');
  }
};

jest.mock('electron', () => ({}));
jest.mock('main/windowsRegistry', () => ({
  hasRegistryKey: (hive: string, key: string) =>
    mockKeys.has(`${hive}\\${key}`),
  readRegistryText: (hive: string, key: string, value: string) => {
    mockAsk(hive, key);
    return mockValues.get(`${hive}\\${key}\\${value}`);
  },
  readRegistryNumber: (hive: string, key: string, value: string) => {
    mockAsk(hive, key);
    return mockValues.get(`${hive}\\${key}\\${value}`);
  },
}));

// eslint-disable-next-line import/first -- the mocks above stand in front of it
import {
  getConfigPath,
  isEngineInstalled,
  isEqualizerAPOInstalled,
  readMicEffectsEnabled,
} from 'main/registry';

const UNINSTALL =
  'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\EqualizerAPO';
const NATIVE_KEY = 'HKLM\\SOFTWARE\\EqualizerAPO';
const WOW_KEY = 'HKLM\\SOFTWARE\\Wow6432Node\\EqualizerAPO';

const originalPlatform = Object.getOwnPropertyDescriptor(process, 'platform');

beforeEach(() => {
  Object.defineProperty(process, 'platform', { value: 'win32' });
  mockKeys.clear();
  mockValues.clear();
  mockRefused.clear();
});

afterEach(() => {
  if (originalPlatform) {
    Object.defineProperty(process, 'platform', originalPlatform);
  }
});

it('hears an install and an uninstall made while the app runs', async () => {
  expect(await isEqualizerAPOInstalled()).toBe(false);
  await expect(getConfigPath('apo')).rejects.toThrow(
    'Equalizer APO not installed',
  );

  mockKeys.add(UNINSTALL);
  mockValues.set(`${NATIVE_KEY}\\ConfigPath`, 'D:\\Música\\均衡器\\config');
  expect(await isEngineInstalled('apo')).toBe(true);
  expect(await getConfigPath('apo')).toBe('D:\\Música\\均衡器\\config');

  mockKeys.delete(UNINSTALL);
  expect(await isEngineInstalled('apo')).toBe(false);
});

it('takes the 32-bit key when the 64-bit one says nothing, and only then', async () => {
  mockKeys.add(UNINSTALL);
  mockValues.set(`${WOW_KEY}\\ConfigPath`, 'C:\\thirty-two');
  expect(await getConfigPath('apo')).toBe('C:\\thirty-two');

  mockRefused.add(NATIVE_KEY);
  expect(await getConfigPath('apo')).toBe('C:\\thirty-two');

  mockRefused.clear();
  mockValues.set(`${NATIVE_KEY}\\ConfigPath`, '');
  expect(await getConfigPath('apo')).toBe('C:\\thirty-two');

  mockValues.set(`${NATIVE_KEY}\\ConfigPath`, 'C:\\sixty-four');
  expect(await getConfigPath('apo')).toBe('C:\\sixty-four');
});

it('says it is installed with no folder when neither key names one', async () => {
  mockKeys.add(UNINSTALL);
  expect(await isEqualizerAPOInstalled()).toBe(true);
  await expect(getConfigPath('apo')).rejects.toThrow('Config path not found');
});

it('reads a microphone’s enhancements, on unless Windows says off', async () => {
  const guid = '{1F0E3D5C-0000-4000-8000-0123456789AB}';
  const key = `HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\MMDevices\\Audio\\Capture\\${guid.toLowerCase()}\\Properties`;
  const off = `${key}\\{1da5d803-d492-4edd-8c23-e0c0ffee7f0e},5`;
  expect(await readMicEffectsEnabled(guid)).toBeUndefined();

  mockKeys.add(key);
  expect(await readMicEffectsEnabled(guid)).toBe(true);
  mockValues.set(off, 1);
  expect(await readMicEffectsEnabled(guid)).toBe(false);
  mockValues.set(off, 0);
  expect(await readMicEffectsEnabled(guid)).toBe(true);

  mockRefused.add(key);
  await expect(readMicEffectsEnabled(guid)).rejects.toThrow('answered 5');
});
