/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Main's reader and setter of Windows' microphone, on a stand-in for the
 * PowerShell script: nothing here changes a setting on the machine.
 */

import { createWindowsMic } from '../../../main/windowsMic';

jest.mock('electron-log', () => ({ error: jest.fn() }));

const KRAKEN = '{68C4C60D-B79B-4787-99F5-4C5A20173247}';
const CHAT = '{525704FC-ACD0-4329-854F-807514ED518B}';

describe('createWindowsMic', () => {
  it('reads both places from the script', async () => {
    const run = jest.fn(async () => ({ ok: true, apps: KRAKEN, calls: CHAT }));
    await expect(createWindowsMic(run, 'win32').read()).resolves.toEqual({
      apps: KRAKEN,
      calls: CHAT,
    });
    expect(run).toHaveBeenCalledWith();
  });

  it('shares a read already being asked', async () => {
    const run = jest.fn(async () => ({ ok: true, apps: KRAKEN, calls: CHAT }));
    const windows = createWindowsMic(run, 'win32');
    await Promise.all([windows.read(), windows.read()]);
    expect(run).toHaveBeenCalledTimes(1);
    // And asks again once it has answered.
    await windows.read();
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('sets the mic by its upper-case id and answers the new places', async () => {
    const run = jest.fn(async (set?: string) => ({
      ok: true,
      apps: set ?? CHAT,
      calls: set ?? CHAT,
    }));
    await expect(
      createWindowsMic(run, 'win32').set(KRAKEN.toLowerCase()),
    ).resolves.toEqual({ apps: KRAKEN, calls: KRAKEN });
    expect(run).toHaveBeenCalledWith(KRAKEN);
  });

  it('sets only after the read in flight and the set before it', async () => {
    const order: string[] = [];
    let finishRead: () => void = () => undefined;
    const run = jest.fn(
      (set?: string) =>
        new Promise<unknown>((resolve) => {
          const answer = { ok: true, apps: set ?? CHAT, calls: set ?? CHAT };
          if (set === undefined) {
            finishRead = () => {
              order.push('read');
              resolve(answer);
            };
            return;
          }
          order.push(`set ${set}`);
          resolve(answer);
        }),
    );
    const windows = createWindowsMic(run, 'win32');
    const read = windows.read();
    const first = windows.set(CHAT);
    const second = windows.set(KRAKEN);
    // Every chained step that could run without the read has had its turn:
    // a set that did not wait would have reached the script by now.
    for (let turn = 0; turn < 10; turn += 1) {
      // eslint-disable-next-line no-await-in-loop -- one microtask turn each, in order
      await Promise.resolve();
    }
    expect(order).toEqual([]);
    finishRead();
    await Promise.all([read, first, second]);
    expect(order).toEqual(['read', `set ${CHAT}`, `set ${KRAKEN}`]);
  });

  it('answers undefined where Windows refused the change', async () => {
    const run = jest.fn(async () => ({ ok: false, error: 'No active mic' }));
    await expect(
      createWindowsMic(run, 'win32').set(KRAKEN),
    ).resolves.toBeUndefined();
  });

  it('never runs the script for a bad id or away from Windows', async () => {
    const run = jest.fn(async () => ({ ok: true, apps: KRAKEN }));
    await expect(
      createWindowsMic(run, 'win32').set('KRAKEN'),
    ).resolves.toBeUndefined();
    await expect(
      createWindowsMic(run, 'linux').set(KRAKEN),
    ).resolves.toBeUndefined();
    await expect(
      createWindowsMic(run, 'darwin').read(),
    ).resolves.toBeUndefined();
    expect(run).not.toHaveBeenCalled();
  });
});
