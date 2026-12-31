/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The output list's helper, compiled with the app instead of on every PC.
 *
 * `assets/windows-audio-devices.ps1` does its work in C#. Compiled where
 * FluidEQ runs, that is a library signed by nobody: with Smart App Control on,
 * Windows refuses to load it and says that part of FluidEQ was blocked (2.0
 * to 3.1.0). Compiled here it ships signed like every other file of ours.
 *
 * The script compiles it, from the same source it compiles for itself in
 * development, so there is one source and never two to keep alike.
 *
 * A step of its own in `pnpm build` and not a line in build-native-dsp.ts: it
 * makes no sound, and that file is part of what the sound's evidence pins
 * (music-dsp-evidence.ts).
 *
 * In a folder of its own, here and in the app, never beside the engine's setup
 * program: that one copies every library next to it into Program Files, and
 * installs nothing at all when it meets one it was not built with
 * (native/system-apo/setup/commands.cpp).
 */
import { spawnSync } from 'child_process';
import { existsSync, mkdirSync, rmSync } from 'fs';
import path from 'path';

import { OUTPUT_LIST_FOLDER, OUTPUT_LIST_HELPER } from './release-files';
import { POWERSHELL_PATH } from '../../src/main/powershell';

const ROOT = path.join(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'assets', 'windows-audio-devices.ps1');

/** Compiles the helper into `folder`, always: a kept one could be old. */
export const buildOutputListHelper = (folder: string): string => {
  const helper = path.join(folder, OUTPUT_LIST_HELPER);
  mkdirSync(folder, { recursive: true });
  rmSync(helper, { force: true });
  // Windows PowerShell, whose .NET is the one that will load it: PowerShell 7
  // compiles for another.
  const built = spawnSync(
    POWERSHELL_PATH,
    [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      SCRIPT,
      '-BuildAssemblyPath',
      helper,
    ],
    { encoding: 'utf8', windowsHide: true },
  );
  if (built.status !== 0 || !existsSync(helper)) {
    throw new Error(
      `the output list's helper was not compiled: ${built.stderr || built.stdout || built.error}`,
    );
  }
  return helper;
};

if (require.main === module && process.platform === 'win32') {
  const helper = buildOutputListHelper(
    path.join(ROOT, 'native', '.build', OUTPUT_LIST_FOLDER),
  );
  console.log(`output list helper: ${helper}`);
}
