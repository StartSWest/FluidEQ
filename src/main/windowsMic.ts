/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Windows' microphone for apps and for calls (`common/windowsMic.ts`), read
 * and set by `windows-mic-default.ps1`.
 *
 * One PowerShell per question, about a second: a read already being asked is
 * shared, and a set waits for the read in flight and for the set before it,
 * so two quick picks land in the order they were made.
 */

import { execFile } from 'child_process';
import log from 'electron-log';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { clampWindowsMic, IWindowsMic } from '../common/windowsMic';
import { POWERSHELL_PATH } from './powershell';

const execFileAsync = promisify(execFile);

const MIC_ID = /^\{[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}$/i;

/** Runs the script, setting `set` first when given; its one JSON object. */
export type TRunWindowsMicScript = (set?: string) => Promise<unknown>;

const scriptPath = (): string => {
  const packaged = path.join(
    process.resourcesPath,
    'assets',
    'windows-mic-default.ps1',
  );
  const development = path.join(
    __dirname,
    '../../assets/windows-mic-default.ps1',
  );
  return fs.existsSync(packaged) ? packaged : development;
};

export const runWindowsMicScript: TRunWindowsMicScript = async (set) => {
  const { stdout } = await execFileAsync(
    POWERSHELL_PATH,
    [
      '-NoLogo',
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      scriptPath(),
      ...(set ? ['-Set', set] : []),
    ],
    { windowsHide: true, maxBuffer: 1024 * 1024 },
  );
  return JSON.parse(stdout.trim()) as unknown;
};

const answerOf = (answer: unknown): IWindowsMic | undefined =>
  typeof answer === 'object' &&
  answer !== null &&
  (answer as { ok?: unknown }).ok === true
    ? clampWindowsMic(answer)
    : undefined;

export const createWindowsMic = (
  run: TRunWindowsMicScript = runWindowsMicScript,
  platform: NodeJS.Platform = process.platform,
) => {
  let reading: Promise<IWindowsMic | undefined> | undefined;
  let lastSet: Promise<unknown> = Promise.resolve();

  /** Windows' two places, or undefined where Windows could not be asked. */
  const read = (): Promise<IWindowsMic | undefined> => {
    if (platform !== 'win32') {
      return Promise.resolve(undefined);
    }
    if (!reading) {
      reading = run()
        .then(answerOf)
        .finally(() => {
          reading = undefined;
        });
    }
    return reading;
  };

  /**
   * Makes `guid` Windows' microphone for apps and calls, then answers the
   * places as Windows holds them after it: undefined where the script failed
   * (an unplugged mic, a refused change), so the tab says so.
   */
  const set = (guid: string): Promise<IWindowsMic | undefined> => {
    if (platform !== 'win32' || !MIC_ID.test(guid)) {
      return Promise.resolve(undefined);
    }
    const id = guid.toUpperCase();
    const waitFor = Promise.all([reading, lastSet]).catch(() => undefined);
    const setting = waitFor
      .then(() => run(id))
      .then((answer) => {
        const after = answerOf(answer);
        if (!after) {
          const said =
            typeof answer === 'object' && answer !== null
              ? (answer as { error?: unknown }).error
              : undefined;
          log.error(
            `Windows did not make ${id} its microphone: ${String(said)}`,
          );
        }
        return after;
      });
    lastSet = setting.catch(() => undefined);
    return setting;
  };

  return { read, set };
};
