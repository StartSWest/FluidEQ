/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The engine's setup is held to the publisher of the FluidEQ that runs it,
 * right before it asks for administrator rights (`engineSetupSignature.ts`).
 */

import {
  engineSetupRefusal,
  FOREIGN_SETUP_REFUSAL,
  forgetOwnPublisher,
} from '../../../main/engineSetupSignature';

jest.mock('electron-log', () => ({
  __esModule: true,
  default: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const PUBLISHER = 'FluidEQ Test Publisher';
const SETUP = 'C:\\FluidEQ\\resources\\native\\FluidEQ-Engine-Setup.exe';

const signed = (path: string, simpleName: string, status = 'Valid') => ({
  path,
  simpleName,
  status,
  subject: `CN=${simpleName}`,
});

/** Windows, answering for the app and for its setup. */
const windows = (
  app: () => ReturnType<typeof signed>,
  setup: () => ReturnType<typeof signed>,
) =>
  jest.fn(async (path: string) =>
    path === process.execPath ? app() : setup(),
  );

const ours = () => signed(process.execPath, PUBLISHER);

const { platform } = process;
beforeEach(() => {
  forgetOwnPublisher();
  Object.defineProperty(process, 'platform', { value: 'win32' });
});
afterEach(() => {
  Object.defineProperty(process, 'platform', { value: platform });
});

describe("the engine's setup, before it asks for administrator rights", () => {
  it('is run when it is signed by the publisher of the app that runs it', async () => {
    const inspect = windows(ours, () => signed(SETUP, PUBLISHER));
    await expect(
      engineSetupRefusal(SETUP, PUBLISHER, inspect),
    ).resolves.toBeUndefined();
    expect(inspect).toHaveBeenCalledWith(SETUP);
  });

  it.each([
    ['by somebody else', () => signed(SETUP, 'Somebody Else')],
    ['by nobody', () => signed(SETUP, '', 'NotSigned')],
    ['and changed since', () => signed(SETUP, PUBLISHER, 'HashMismatch')],
  ])('is not run when it is signed %s', async (_how, setup) => {
    await expect(
      engineSetupRefusal(SETUP, PUBLISHER, windows(ours, setup)),
    ).resolves.toBe(FOREIGN_SETUP_REFUSAL);
  });

  it('is asked about every time, and the app once', async () => {
    const answers = [PUBLISHER, 'Somebody Else'];
    const inspect = windows(ours, () => signed(SETUP, answers.shift() ?? ''));
    await expect(
      engineSetupRefusal(SETUP, PUBLISHER, inspect),
    ).resolves.toBeUndefined();
    await expect(engineSetupRefusal(SETUP, PUBLISHER, inspect)).resolves.toBe(
      FOREIGN_SETUP_REFUSAL,
    );
    expect(
      inspect.mock.calls.filter(([path]) => path === process.execPath),
    ).toHaveLength(1);
  });

  it('is run by a FluidEQ that is not signed itself, as a test build is', async () => {
    const inspect = windows(
      () => signed(process.execPath, '', 'NotSigned'),
      () => signed(SETUP, '', 'NotSigned'),
    );
    await expect(
      engineSetupRefusal(SETUP, PUBLISHER, inspect),
    ).resolves.toBeUndefined();
    expect(inspect).not.toHaveBeenCalledWith(SETUP);
  });

  it('is run where Windows cannot be asked about it', async () => {
    const inspect = windows(ours, () => {
      throw new Error('PowerShell is not there');
    });
    await expect(
      engineSetupRefusal(SETUP, PUBLISHER, inspect),
    ).resolves.toBeUndefined();
  });

  it('is asked about by no build without a publisher, nor off Windows', () => {
    const inspect = windows(ours, () => signed(SETUP, 'Somebody Else'));
    expect(engineSetupRefusal(SETUP, '', inspect)).toBeUndefined();
    Object.defineProperty(process, 'platform', { value: 'linux' });
    expect(engineSetupRefusal(SETUP, PUBLISHER, inspect)).toBeUndefined();
    expect(inspect).not.toHaveBeenCalled();
  });
});
