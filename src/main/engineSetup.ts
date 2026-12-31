/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Driving `FluidEQ-Engine-Setup.exe` — the only program that ever writes the
 * registry keys the FluidEQ Engine needs.
 *
 * Every mutating command (`install`, `attach`, `detach`, `uninstall`,
 * `restart-audio`) self-elevates inside the helper: it relaunches itself with
 * `runas`, waits, and prints the elevated run's `last-setup.json` back to its
 * own stdout. This module never touches `runas` itself and never builds a
 * command line as a string — `execFile` is given an argv array, so a GUID or
 * an argument can never be interpreted as shell syntax.
 */

import { execFile } from 'child_process';
import { existsSync } from 'fs';
import path from 'path';
import log from 'electron-log';
import { BESIDE_SETUP_REFUSAL, leavesEngineAlone } from './besideCopy';
import { engineSetupRefusal } from './engineSetupSignature';
import { startHelper } from './helperSpawn';
import { IFluidEngineEndpoint } from '../common/audioEngine';
import { runLinuxEngineSetup } from './linux/linuxEngineStatus';
import { windowsAudioRestarted } from './windowsAudioRestarts';

/**
 * `settle` is the one that never elevates: it waits until Windows audio has
 * finished starting or stopping, for the app's own retries (`engineRetry.ts`).
 * Every other command is tried up to three times inside its elevated run.
 */
export type TEngineSetupCommand =
  | 'install'
  | 'uninstall'
  | 'attach'
  | 'detach'
  // Equalizer APO out of every output's effect list, and back again. One
  // engine at a time is the rule both of these serve: with both registered,
  // which one a stream goes through is decided by the slot each landed in
  // and the mode the stream uses, and on one machine that meant Equalizer
  // APO ran and the FluidEQ Engine never did, with both reported as on.
  | 'suspend-apo'
  | 'restore-apo'
  // A microphone's own effects off, recorded first, and back from the
  // record: every effect but the FluidEQ Engine's out of the lists Windows
  // reads (`own_effects.h`).
  | 'suspend-mic-effects'
  | 'restore-mic-effects'
  // The same for an output — a headset's own software (THX, Nahimic, a
  // sound card's effects) — where the engine may sit in a value that holds
  // one effect, so a vendor's value is removed under the record rather than
  // shadowed by a list (`output_effects.h`). The helper refuses an output
  // the FluidEQ Engine is not on.
  | 'suspend-output-effects'
  | 'restore-output-effects'
  | 'restart-audio'
  | 'settle';

export interface IEngineSetupResult {
  ok: boolean;
  /** Exit code 2: the UAC prompt was shown and the user said no. */
  declined: boolean;
  error?: string;
  endpoints: IFluidEngineEndpoint[];
}

const ENGINE_SETUP_EXECUTABLE =
  process.platform === 'win32'
    ? 'FluidEQ-Engine-Setup.exe'
    : 'FluidEQ-Engine-Setup';

/**
 * `resourcesPath` is Electron's, not Node's.
 *
 * Read through a widening rather than declared as always present, because
 * this module is loaded outside Electron by the unit suite, where the
 * property is genuinely absent.
 */
const resourcesPath = (): string => {
  const { resourcesPath: found } = process as NodeJS.Process & {
    resourcesPath?: string;
  };
  return typeof found === 'string' ? found : '';
};

/**
 * In build order: packaged first, then the two development layouts —
 * mirrors `dspHost/hostPath.ts`'s search for `FluidEQ-DSP.exe` exactly, for
 * the same reason: `__dirname` differs between `pnpm dev` (`src/main`),
 * a production build (`dist/main`) and a packaged app (`resources/`).
 */
const candidates = (): string[] => [
  path.join(resourcesPath(), 'native', ENGINE_SETUP_EXECUTABLE),
  path.join(__dirname, '../../../native/.build/bin', ENGINE_SETUP_EXECUTABLE),
  path.join(__dirname, '../../native/.build/bin', ENGINE_SETUP_EXECUTABLE),
];

/**
 * The setup helper's path, packaged or in development.
 *
 * Unlike `findDspHostExecutable`, this never returns `undefined` for a
 * missing binary: `runEngineSetup` has to hand `execFile` something to spawn
 * even on a machine where the helper genuinely is not there yet, and the
 * `ENOENT` that produces is already the exact failure `runEngineSetup` turns
 * into an `IEngineSetupResult` instead of a thrown error. The first
 * candidate stands in as the "expected" location when none exist, so the
 * error that reaches the log names where the helper was supposed to be.
 */
export const getEngineSetupPath = (): string =>
  candidates().find((candidate) => existsSync(candidate)) ?? candidates()[0];

interface IRawSetupEndpoint {
  guid?: unknown;
  attached?: unknown;
  error?: unknown;
}

interface IParsedSetupEndpoint {
  guid: string;
  attached: boolean;
}

const isRawSetupEndpoint = (
  value: unknown,
): value is IRawSetupEndpoint & IParsedSetupEndpoint =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as IRawSetupEndpoint).guid === 'string' &&
  typeof (value as IRawSetupEndpoint).attached === 'boolean';

/**
 * The helper's endpoint list carries `guid`/`attached`, and `error` only on
 * the endpoints `--attach-all` could not attach or an install could not give
 * their processing mode (`complete_modes`) — `backupExists` belongs to
 * the `status` command's document, not this one (see `commands.cpp`'s
 * `result_json`) — so it is always `false` here rather than left `undefined`
 * and silently disagreeing with `IFluidEngineEndpoint`. `error`'s type is
 * checked here rather than trusted from the guard above, which only vouches
 * for `guid`/`attached`.
 */
const parseSetupEndpoints = (value: unknown): IFluidEngineEndpoint[] =>
  Array.isArray(value)
    ? value.filter(isRawSetupEndpoint).map((endpoint) => ({
        guid: endpoint.guid,
        attached: endpoint.attached,
        backupExists: false,
        ...(typeof endpoint.error === 'string' && endpoint.error.length > 0
          ? { error: endpoint.error }
          : {}),
      }))
    : [];

interface IRawSetupResult {
  ok?: unknown;
  error?: unknown;
  endpoints?: unknown;
}

/**
 * Turns the helper's stdout and exit code into one verdict.
 *
 * Pure and total: every shape the helper can produce, and several it should
 * never produce (empty stdout, garbage, a missing `ok`), all resolve to a
 * value rather than a thrown exception, because this runs on the far side of
 * a process boundary where "the contract was violated" is itself a normal
 * outcome to report, not a bug to crash over.
 *
 * Exit code 2 always means declined, whatever stdout says — the elevation
 * prompt can be dismissed before the child ever gets to print anything, so a
 * present-but-unhelpful document must not be allowed to overrule the exit
 * code the way it would for the ok/fail codes.
 */
export const parseEngineSetupOutput = (
  stdout: string,
  exitCode: number | null,
): IEngineSetupResult => {
  const declined = exitCode === 2;
  const text = stdout.trim();
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : undefined;
  } catch {
    parsed = undefined;
  }

  if (parsed !== undefined && typeof parsed === 'object' && parsed !== null) {
    const raw = parsed as IRawSetupResult;
    const error =
      typeof raw.error === 'string' && raw.error.length > 0
        ? raw.error
        : undefined;
    const isStale = exitCode !== 0 && !declined && raw.ok === true;
    return {
      // The document alone is not enough: when elevation fails, the helper
      // prints the last run's again, "ok" and all. Every run that worked
      // leaves with 0.
      ok: exitCode === 0 && raw.ok === true,
      declined,
      error: isStale ? 'The setup helper did not finish.' : error,
      endpoints: isStale ? [] : parseSetupEndpoints(raw.endpoints),
    };
  }

  return {
    ok: false,
    declined,
    error: declined
      ? undefined
      : 'The setup helper produced no readable result.',
    endpoints: [],
  };
};

/**
 * `execFile`'s own `maxBuffer` option only truncates output when a callback
 * is passed to it; this module reads `stdout`/`stderr` off the events by
 * hand instead (see below), so passing `maxBuffer` here would be silently
 * ignored and stdout could grow without bound. Capped by hand instead: once
 * accumulated stdout crosses this, further chunks are dropped and the result
 * is treated as a parse failure rather than let a runaway helper grow the
 * buffer forever.
 *
 * The same cap applies to stderr, which had none: it is drained so a chatty
 * child cannot block on a full pipe, and "drained without bound" is the same
 * unbounded buffer with a different name — one this process would go on
 * holding for a helper that never stops writing.
 */
const MAX_OUTPUT_BYTES = 1024 * 1024;

/**
 * Starts the helper and reads what it says.
 *
 * `exePath` defaults to `getEngineSetupPath()` (`runEngineSetup`, below) but
 * stays a parameter so a
 * test can point it at a path that does not exist, without a UAC prompt or a
 * real registry write ever becoming possible from the unit suite: the
 * `status` command is the only one this module has any business running
 * unattended, and even that lives in `engineStatus.ts`.
 *
 * `execFile` is given no callback, so Node neither buffers output for us nor
 * turns a spawn failure into a rejected promise — both are handled by hand
 * below, which is what lets an `ENOENT` resolve as `ok: false` instead of
 * throwing out of an `await`.
 */
const startEngineSetup = (
  command: TEngineSetupCommand,
  args: string[],
  exePath: string,
): Promise<IEngineSetupResult> =>
  new Promise((resolve) => {
    let stdout = '';
    let stdoutBytes = 0;
    let stdoutOverflowed = false;
    let stderr = '';
    let stderrBytes = 0;
    let settled = false;

    const child = startHelper(
      'FluidEQ Engine Setup',
      () =>
        execFile(exePath, [command, ...args], {
          windowsHide: true,
        }),
      'this engine command reports a failure',
    );
    if (!child) {
      // Refused outright rather than through `error`: the same answer.
      resolve({
        ok: false,
        declined: false,
        error: 'The setup helper could not be started.',
        endpoints: [],
      });
      return;
    }

    child.stdout?.on('data', (chunk: Buffer | string) => {
      if (stdoutOverflowed) {
        return;
      }
      stdoutBytes += Buffer.byteLength(chunk);
      if (stdoutBytes > MAX_OUTPUT_BYTES) {
        stdoutOverflowed = true;
        return;
      }
      stdout += chunk.toString();
    });
    // Kept reading past the cap — the pipe still has to drain — but nothing
    // over it is retained. Only the first megabyte can reach the log, which
    // is already more of a helper's complaint than anyone will read.
    child.stderr?.on('data', (chunk: Buffer | string) => {
      if (stderrBytes > MAX_OUTPUT_BYTES) {
        return;
      }
      stderrBytes += Buffer.byteLength(chunk);
      if (stderrBytes > MAX_OUTPUT_BYTES) {
        return;
      }
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      if (settled) {
        return;
      }
      settled = true;
      log.error(`FluidEQ Engine Setup could not be started: ${error.message}`);
      resolve({
        ok: false,
        declined: false,
        error: error.message,
        endpoints: [],
      });
    });

    child.on('close', (code) => {
      if (settled) {
        return;
      }
      settled = true;
      if (stderr.trim()) {
        log.error(
          `FluidEQ Engine Setup (${command}) wrote to stderr: ${stderr.trim()}`,
        );
      }
      if (stdoutOverflowed) {
        log.error(
          `FluidEQ Engine Setup (${command}) stdout exceeded 1 MiB; treating as unreadable.`,
        );
        resolve({
          ok: false,
          declined: false,
          error: 'The setup helper produced too much output to read.',
          endpoints: [],
        });
        return;
      }
      const result = parseEngineSetupOutput(stdout, code);
      // Every engine command, with what came of it. These are the moments a
      // machine's engine changes — installed, attached, switched, restarted —
      // and until 1.7.1 only the failures were written down, so a log from a
      // machine where the engine was silently doing nothing could not even
      // show whether anything had asked it to do something.
      log.info(
        `FluidEQ Engine Setup (${command}) exited ${code}: ` +
          `ok=${result.ok}${result.declined ? ' (consent declined)' : ''}` +
          `${result.error ? ` error=${result.error}` : ''}` +
          `${result.endpoints.length ? ` outputs=${result.endpoints.length}` : ''}`,
      );
      // A partial `--attach-all` reports `ok: true` — one usable engine is
      // enough — and so does an install that could not give one output its
      // processing mode, so a failed endpoint's guid and reason would
      // otherwise never reach anywhere a user or a bug report could find
      // them. The helper's reason says which of the two it was.
      result.endpoints
        .filter((endpoint) => endpoint.error)
        .forEach((endpoint) => {
          log.warn(
            `FluidEQ Engine Setup (${command}) failed on ${endpoint.guid}: ${endpoint.error}`,
          );
        });
      // Told even when the run failed later on: the restart may already have
      // ended every stream, and reopening a stream that was not ended costs
      // a moment of silence. A declined prompt never ran anything.
      if (
        !result.declined &&
        (command === 'restart-audio' || args.includes('--restart-audio'))
      ) {
        windowsAudioRestarted();
      }
      resolve(result);
    });
  });

/**
 * Runs one setup command and resolves with what happened — never rejects.
 *
 * Not at all in a copy that leaves the engine to another, nor when the setup
 * on disk is not the one FluidEQ came with (`engineSetupSignature.ts`). `settle`
 * is not asked about: it is the one command that takes no administrator
 * rights, and it runs between the tries of the others.
 */
export const runEngineSetup = (
  command: TEngineSetupCommand,
  args: string[],
  namedPath?: string,
): Promise<IEngineSetupResult> => {
  const refused = (error: string): IEngineSetupResult => ({
    ok: false,
    declined: false,
    error,
    endpoints: [],
  });
  if (leavesEngineAlone()) {
    // The engine, its outputs and Windows audio are the other copy's
    // (`besideCopy.ts`): nothing here may prompt, attach or restart.
    log.info(
      `FluidEQ Engine Setup (${command}) not run: ${BESIDE_SETUP_REFUSAL}`,
    );
    return Promise.resolve(refused(BESIDE_SETUP_REFUSAL));
  }
  // Linux has no setup helper: nothing to install or attach, and "restart
  // Windows audio" restarts the engine (`linux/linuxEngineStatus.ts`). A
  // helper the caller names is always the one run.
  if (process.platform === 'linux' && namedPath === undefined) {
    return runLinuxEngineSetup(command);
  }
  const exePath = namedPath ?? getEngineSetupPath();
  const asked = command === 'settle' ? undefined : engineSetupRefusal(exePath);
  return asked
    ? asked.then((refusal) =>
        refusal === undefined
          ? startEngineSetup(command, args, exePath)
          : refused(refusal),
      )
    : startEngineSetup(command, args, exePath);
};
