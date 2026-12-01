/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  createHelperRunning,
  FLUIDWALLPAPERS_HELPER,
} from '../../../main/desktopShare/helperRunning';

// The one check FluidEQ makes at launch when FluidWallpapers is installed and
// silent on the channel (FluidWallpapers' one-engine design, §5.5 step 4).

describe("FluidWallpapers' helper in this session", () => {
  it('asks tasklist for its image in our session, as CSV', async () => {
    const run = jest.fn(() => Promise.resolve(''));
    await createHelperRunning({ sessionId: () => 3, run })();
    expect(run).toHaveBeenCalledWith([
      '/FI',
      `IMAGENAME eq ${FLUIDWALLPAPERS_HELPER}`,
      '/FI',
      'SESSION eq 3',
      '/FO',
      'CSV',
      '/NH',
    ]);
  });

  it('finds it in its CSV line, whatever the language around it', async () => {
    const run = () =>
      Promise.resolve(
        `\r\n"${FLUIDWALLPAPERS_HELPER}","4212","Console","3","12.345 K"\r\n`,
      );
    await expect(
      createHelperRunning({ sessionId: () => 3, run })(),
    ).resolves.toBe(true);
  });

  it("reads tasklist's no-match note, in any language, as not running", async () => {
    const notes = [
      'INFO: No tasks are running which match the specified criteria.',
      'INFORMACIÓN: no hay tareas ejecutándose que coincidan con los criterios especificados.',
    ];
    const answers = await Promise.all(
      notes.map((note) =>
        createHelperRunning({
          sessionId: () => 1,
          run: () => Promise.resolve(note),
        })(),
      ),
    );
    expect(answers).toEqual([false, false]);
  });

  it('does not take another image of a similar name', async () => {
    const run = () =>
      Promise.resolve('"FluidWallpapers-Host.exe.bak","1","Console","3","1 K"');
    await expect(
      createHelperRunning({ sessionId: () => 3, run })(),
    ).resolves.toBe(false);
  });

  it('fails as tasklist fails, and with no session id asks nothing', async () => {
    const run = jest.fn(() => Promise.reject(new Error('not found')));
    await expect(
      createHelperRunning({ sessionId: () => 1, run })(),
    ).rejects.toThrow('not found');
    const unasked = jest.fn(() => Promise.resolve(''));
    await expect(
      createHelperRunning({
        sessionId: () => {
          throw new Error('no session');
        },
        run: unasked,
      })(),
    ).rejects.toThrow('no session');
    expect(unasked).not.toHaveBeenCalled();
  });
});
