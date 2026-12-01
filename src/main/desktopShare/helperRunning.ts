/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { execFile } from 'node:child_process';
import { join } from 'node:path';

/**
 * Whether FluidWallpapers' desktop helper runs in this Windows session
 * (FluidWallpapers' one-engine design, §5.5 step 4): asked once at launch,
 * only while FluidWallpapers is installed and has not answered on the
 * channel — an older FluidWallpapers that speaks no version, or a link that
 * failed. Then FluidEQ leaves the desktop to it until the next trigger, the
 * mirror of FluidWallpapers' own rule for FluidEQ's helper.
 *
 * One `tasklist` run, awaited for as long as it takes: no deadline. The
 * image name is read from its CSV column, which no language changes.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

/** FluidWallpapers' helper (its `windowsHost.ts`, `HOST_EXECUTABLE`). */
export const FLUIDWALLPAPERS_HELPER = 'FluidWallpapers-Host.exe';

/** Runs `tasklist` with these arguments; resolves its output. */
export type TRunTasklist = (args: readonly string[]) => Promise<string>;

const runTasklist: TRunTasklist = (args) =>
  new Promise((resolve, reject) => {
    execFile(
      join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'tasklist.exe'),
      [...args],
      { windowsHide: true },
      (error, stdout) => {
        if (error) {
          reject(error);
        } else {
          resolve(stdout);
        }
      },
    );
  });

/** The first CSV column of each line: the image name, quoted. */
const imagesOf = (output: string): string[] =>
  output
    .split(/\r?\n/)
    .map((line) => /^"([^"]*)"/.exec(line.trim())?.[1])
    .filter((image): image is string => image !== undefined);

export const createHelperRunning =
  ({
    sessionId,
    run = runTasklist,
  }: {
    /** This process's Windows session id; throws when it cannot be read. */
    sessionId: () => number;
    run?: TRunTasklist;
  }) =>
  async (): Promise<boolean> => {
    const session = sessionId();
    const output = await run([
      '/FI',
      `IMAGENAME eq ${FLUIDWALLPAPERS_HELPER}`,
      '/FI',
      `SESSION eq ${session}`,
      '/FO',
      'CSV',
      '/NH',
    ]);
    return imagesOf(output).some(
      (image) => image.toLowerCase() === FLUIDWALLPAPERS_HELPER.toLowerCase(),
    );
  };
