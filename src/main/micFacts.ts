/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Windows does with one microphone, read for the Mic tab
 * (`common/micFacts.ts`): `windows-mic-facts.ps1` asks Windows' own audio
 * interfaces and changes nothing.
 *
 * One PowerShell per question, about a second, so a question already being
 * asked for a microphone is shared rather than asked again: the tab asks on
 * every mic change and every return to the window.
 */

import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { clampMicFacts, IMicFacts } from '../common/micFacts';
import { POWERSHELL_PATH } from './powershell';

const execFileAsync = promisify(execFile);

const MIC_ID = /^\{[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\}$/i;

/** Runs the script for one microphone and answers its one JSON object. */
export type TRunMicFactsScript = (micId: string) => Promise<unknown>;

const scriptPath = (): string => {
  const packaged = path.join(
    process.resourcesPath,
    'assets',
    'windows-mic-facts.ps1',
  );
  const development = path.join(
    __dirname,
    '../../assets/windows-mic-facts.ps1',
  );
  return fs.existsSync(packaged) ? packaged : development;
};

export const runMicFactsScript: TRunMicFactsScript = async (micId) => {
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
      '-MicId',
      micId,
      // The tab's own recording of the mic is not "an app using it".
      '-Self',
      process.execPath,
    ],
    { windowsHide: true, maxBuffer: 1024 * 1024 },
  );
  return JSON.parse(stdout.trim()) as unknown;
};

export const createMicFacts = (
  run: TRunMicFactsScript = runMicFactsScript,
  platform: NodeJS.Platform = process.platform,
) => {
  const asking = new Map<string, Promise<IMicFacts | undefined>>();

  /** The facts, or undefined where Windows could not be asked at all. */
  const read = (guid: string): Promise<IMicFacts | undefined> => {
    if (platform !== 'win32' || !MIC_ID.test(guid)) {
      return Promise.resolve(undefined);
    }
    const id = guid.toUpperCase();
    const already = asking.get(id);
    if (already) {
      return already;
    }
    const question = run(id)
      .then((answer) => {
        const ok =
          typeof answer === 'object' &&
          answer !== null &&
          (answer as { ok?: unknown }).ok === true;
        return ok ? clampMicFacts(answer) : undefined;
      })
      .finally(() => {
        asking.delete(id);
      });
    asking.set(id, question);
    return question;
  };

  return { read };
};
