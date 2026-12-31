/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import {
  inspectAuthenticodeSignature,
  verifyAuthenticodePublisher,
  type SignatureInspector,
} from './authenticode';

/**
 * Whether the engine's setup is the one FluidEQ came with, asked right before
 * it is run.
 *
 * It asks Windows for administrator rights, and it lies in the app's own
 * folder, which every program of the user's can write to. A program put in
 * its place would be named by its own publisher on that prompt, or by none,
 * and somebody who just pressed a button in FluidEQ says yes without reading.
 *
 * Asked only where there is something to compare it with: a FluidEQ that is
 * itself signed by the publisher it was built for. A build with no publisher
 * (a fork's, `pnpm dev`) and an unsigned one (a test installer) run theirs as
 * they always did. So does a PC where Windows cannot be asked, with a line in
 * the log: a broken PowerShell is no reason to leave somebody without sound,
 * and the prompt still says who made what it is about to run.
 */

export const FOREIGN_SETUP_REFUSAL =
  'The engine setup is not the one FluidEQ came with. Install FluidEQ again.';

/** The running program cannot change while it runs: asked once. */
let ownPublisher: Promise<string | undefined> | undefined;

const publisherOfThisApp = (
  publisher: string,
  inspect: SignatureInspector,
): Promise<string | undefined> => {
  ownPublisher ??= verifyAuthenticodePublisher(
    process.execPath,
    publisher,
    inspect,
  ).then(({ valid }) => (valid ? publisher : undefined));
  return ownPublisher;
};

const refusalOf = async (
  exePath: string,
  expected: string,
  inspect: SignatureInspector,
): Promise<string | undefined> => {
  const publisher = await publisherOfThisApp(expected, inspect);
  if (publisher === undefined) {
    return undefined;
  }
  const signature = await inspect(exePath).catch((error: unknown) => {
    log.warn(
      `The engine setup's signature could not be read; it is run as it is: ${String(error)}`,
    );
    return undefined;
  });
  if (!signature) {
    return undefined;
  }
  const { valid, reason } = await verifyAuthenticodePublisher(
    exePath,
    publisher,
    async () => signature,
  );
  if (valid) {
    return undefined;
  }
  log.error(`The engine setup was not run: ${reason}`);
  return FOREIGN_SETUP_REFUSAL;
};

/**
 * Why this setup must not be run, or undefined when it may be. Answered at
 * once, with no promise, by a build that has no publisher to hold it to.
 */
export const engineSetupRefusal = (
  exePath: string,
  expected: string = process.env.FLUIDEQ_SIGN_PUBLISHER || '',
  inspect: SignatureInspector = inspectAuthenticodeSignature,
): Promise<string | undefined> | undefined =>
  process.platform === 'win32' && expected.trim() !== ''
    ? refusalOf(exePath, expected.trim(), inspect)
    : undefined;

/** For the tests: the running program is asked about again. */
export const forgetOwnPublisher = (): void => {
  ownPublisher = undefined;
};
