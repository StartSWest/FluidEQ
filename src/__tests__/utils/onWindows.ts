/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * For a test of what FluidEQ does on Windows: its cases run as on Windows,
 * whatever computer runs them.
 *
 * Main asks `process.platform` where Windows and a Mac part ways (the
 * engine's pipe or its socket, the games' launchers or the Dock's apps), and
 * a test written on Windows never said which it meant: the answer was the
 * computer's own. Run on a Mac, such a file took the Mac's path with
 * Windows' stand-ins and failed on something it was not about
 * (`engineProcessStats.test.ts` on `app.getPath`, which only the Mac's
 * socket asks for). Called once at the top of the file.
 */
const onWindows = (): void => {
  const real = Object.getOwnPropertyDescriptor(process, 'platform');
  beforeAll(() => {
    Object.defineProperty(process, 'platform', { value: 'win32' });
  });
  afterAll(() => {
    if (real) {
      Object.defineProperty(process, 'platform', real);
    }
  });
};

export default onWindows;
