/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { app } from 'electron';
import log from 'electron-log';
import fs from 'fs';
import path from 'path';

/** The program that held a scheme before development took it; '' for none. */
const holderOf = async (scheme: string): Promise<string> => {
  try {
    return (await app.getApplicationInfoForProtocol(`${scheme}://`)).path;
  } catch {
    // Nothing holds it, which Electron answers by rejecting.
    return '';
  }
};

/**
 * The entry script `pnpm dev` started (dev-main.cjs), by its full path, read
 * off Electron's own arguments: `require.main` is Electron's default app
 * there, not the script, and electronmon puts `--require <hook>` in front of
 * it. Resolved against the folder dev was started in, because Windows starts
 * a link's program from its own folder.
 */
export const entryScriptOf = (
  argv: readonly string[],
  cwd = process.cwd(),
): string | undefined => {
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--require' || arg === '-r') {
      index += 1;
    } else if (!arg.startsWith('-')) {
      const entry = path.resolve(cwd, arg);
      return fs.existsSync(entry) && fs.statSync(entry).isFile()
        ? entry
        : undefined;
    }
  }
  return undefined;
};

/**
 * `fluideq://` links open the development copy while it runs (Ivan,
 * 2026-12-02: "the preset in the site not opening fluid when I click open on
 * fluid it should be even dev one").
 *
 * Windows keeps one program per scheme for the user, and the installer gave
 * it to the installed FluidEQ, which — finding development already running —
 * refused to start and took the link with it. A build from now on hands its
 * link over (`singleInstance.ts`), but the installed copy on a developer's
 * machine is usually an older one, so development takes the scheme itself:
 * Electron with this entry script, which as a second launch of this build
 * hands its link to the running copy through Electron's own lock
 * (`second-instance`) and goes.
 *
 * Given back on the way out to whatever held it before, normally the
 * installed FluidEQ, so a link clicked with development closed does not
 * start a development main with no renderer server behind it. A development
 * main that dies without quitting leaves the scheme on development until the
 * installed copy next starts and takes it back (`registerAppLinks`).
 */
const takeLinksWhileDeveloping = async (scheme: string): Promise<void> => {
  const entry = entryScriptOf(process.argv);
  if (!entry) {
    log.warn(`Development found no entry script to give ${scheme}:// links.`);
    return;
  }
  const args = [entry];
  const before = await holderOf(scheme);
  if (!app.setAsDefaultProtocolClient(scheme, process.execPath, args)) {
    log.warn(`Development could not take ${scheme}:// links.`);
    return;
  }
  app.once('will-quit', () => {
    // Development's own command reads back as electron.exe; anything else is
    // the program that held the scheme before it.
    const isElsewhere =
      before !== '' &&
      path.resolve(before).toLowerCase() !==
        path.resolve(process.execPath).toLowerCase();
    if (isElsewhere) {
      app.setAsDefaultProtocolClient(scheme, before);
    } else {
      app.removeAsDefaultProtocolClient(scheme, process.execPath, args);
    }
  });
};

export default takeLinksWhileDeveloping;
