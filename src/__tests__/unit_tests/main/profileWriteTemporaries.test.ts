/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { isWriteTemporary } from '../../../main/asyncWriter';
import profileFolders from '../../../main/profileFolders';

/**
 * A save killed between writing its temporary and renaming it over the
 * profile left "Kraken V4 Pro.55996-f05b85b4-…" in the output's folder, and
 * the window listed it as a profile that could not be deleted (Ivan,
 * 2026-12-08). The lists leave such names out, and the launch sweeps them from
 * every profile folder.
 */

it("knows the writer's temporaries, and only them", () => {
  expect(
    isWriteTemporary(
      'Kraken V4 Pro.55996-f05b85b4-56d6-4950-9d6a-1c1d1e1f2a3b.tmp',
    ),
  ).toBe(true);
  // The controls: real profile names, a dot and a ".tmp" of the member's own.
  expect(isWriteTemporary('Kraken V4 Pro')).toBe(false);
  expect(isWriteTemporary('Late night v2.1')).toBe(false);
  expect(isWriteTemporary('my.tmp')).toBe(false);
});

it('names every profile folder for the sweep: both roots and each output under them', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-profiles-'));
  try {
    fs.mkdirSync(path.join(root, 'presets', 'a1b2c3'), { recursive: true });
    fs.mkdirSync(path.join(root, 'preset-baselines', 'a1b2c3'), {
      recursive: true,
    });
    fs.writeFileSync(path.join(root, 'presets', 'Loose file'), '{}');
    expect(profileFolders(root).sort()).toEqual(
      [
        path.join(root, 'preset-baselines'),
        path.join(root, 'preset-baselines', 'a1b2c3'),
        path.join(root, 'presets'),
        path.join(root, 'presets', 'a1b2c3'),
      ].sort(),
    );
    // A data folder with no profiles yet has nothing to sweep.
    expect(profileFolders(path.join(root, 'missing'))).toEqual([]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
