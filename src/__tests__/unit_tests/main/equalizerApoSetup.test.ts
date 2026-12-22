/** @jest-environment node */
import { createHash } from 'crypto';
import fs from 'fs';
import path from 'path';
import { shell } from 'electron';
import { APO_BUNDLE_MISSING } from '../../../common/constants';
import { APO_INSTALLER_SHA256 } from '../../../common/equalizerApoInstaller';
import {
  getEqualizerApoSetupPath,
  runEqualizerApoSetup,
} from '../../../main/equalizerApoSetup';

/** The bundled Equalizer APO installer, asked to run with administrator rights. */

jest.mock('electron', () => ({
  app: { isPackaged: false },
  shell: { openPath: jest.fn(async () => '') },
}));
jest.mock('electron-log', () => ({
  __esModule: true,
  default: { error: jest.fn() },
}));
jest.mock('../../../common/equalizerApoInstaller', () => ({
  APO_INSTALLER_SHA256: jest
    .requireActual('crypto')
    .createHash('sha256')
    .update('the installer as shipped')
    .digest('hex'),
}));

const there = (contents: string | undefined) =>
  jest.spyOn(fs.promises, 'readFile').mockImplementation((async () => {
    if (contents === undefined) {
      throw Object.assign(new Error('none'), { code: 'ENOENT' });
    }
    return Buffer.from(contents);
  }) as unknown as typeof fs.promises.readFile);

beforeEach(() => jest.mocked(shell.openPath).mockClear());
afterEach(() => jest.restoreAllMocks());

it('runs the one that was shipped', async () => {
  there('the installer as shipped');
  await runEqualizerApoSetup();
  expect(shell.openPath).toHaveBeenCalledWith(getEqualizerApoSetupPath());
});

it('runs no other put in its place, and none where there is none', async () => {
  const put = there('somebody else’s program');
  await expect(runEqualizerApoSetup()).rejects.toThrow(APO_BUNDLE_MISSING);
  put.mockRestore();
  there(undefined);
  await expect(runEqualizerApoSetup()).rejects.toThrow(APO_BUNDLE_MISSING);
  expect(shell.openPath).not.toHaveBeenCalled();
});

it('is held to the same file by the setup program', () => {
  const real = jest.requireActual<{ APO_INSTALLER_SHA256: string }>(
    '../../../common/equalizerApoInstaller',
  );
  const script = fs.readFileSync(
    path.join(__dirname, '../../../../assets/nsis/installer.nsh'),
    'utf8',
  );
  expect(script).toContain(
    `!define APO_SETUP_SHA256 "${real.APO_INSTALLER_SHA256}"`,
  );
  // The stand-in above is not the real one by accident.
  expect(APO_INSTALLER_SHA256).toBe(
    createHash('sha256').update('the installer as shipped').digest('hex'),
  );
});
