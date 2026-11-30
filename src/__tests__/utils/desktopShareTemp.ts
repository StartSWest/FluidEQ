/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// FluidWallpapers' `tests/helpers.ts` `tempDir`, for the desktop-sharing
// tests ported from it: the key and real-pipe tests make their key folders
// here, and each is removed after the test that made it.

const made: string[] = [];

/** A fresh temp directory, removed after the current test. */
export default function tempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), `${prefix}-`));
  made.push(dir);
  return dir;
}

afterEach(() => {
  made.splice(0).forEach((dir) => {
    rmSync(dir, { recursive: true, force: true });
  });
});
