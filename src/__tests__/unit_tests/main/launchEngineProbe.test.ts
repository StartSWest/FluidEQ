/** @jest-environment node */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { chooseLaunchEngine } from '../../../main/engineServices';
import {
  getFluidEngineDllPath,
  isEqualizerAPOInstalled,
} from '../../../main/registry';
import onWindows from '../../utils/onWindows';

jest.mock('electron', () => ({
  app: { getPath: () => 'nowhere', on: () => undefined, isPackaged: false },
  ipcMain: { handle: () => undefined, on: () => undefined },
  BrowserWindow: class {},
}));
jest.mock('../../../main/registry', () => ({
  ...jest.requireActual<object>('../../../main/registry'),
  isEqualizerAPOInstalled: jest.fn(),
  getFluidEngineDllPath: jest.fn(),
}));

onWindows();

/**
 * The first thing a launch does. Its registry probe runs a script, and where
 * a policy blocks those it was refused: the launch ended there, with no
 * window, no tray icon and nothing said.
 */
it('opens on a computer that will not answer about Equalizer APO', async () => {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-launch-'));
  try {
    jest
      .mocked(isEqualizerAPOInstalled)
      .mockRejectedValue(new Error('Windows Script Host access is disabled'));
    const dll = path.join(userDataDir, 'FluidEQ-Engine.dll');
    jest.mocked(getFluidEngineDllPath).mockReturnValue(dll);
    await expect(chooseLaunchEngine(userDataDir)).resolves.toBeNull();
    fs.writeFileSync(dll, '');
    await expect(chooseLaunchEngine(userDataDir)).resolves.toBe('fluid');
  } finally {
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
});
