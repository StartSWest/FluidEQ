/**
 * Sign the NSIS plug-ins in electron-builder's cache before the installer is
 * made.
 *
 * The installer unpacks NSIS's plug-in DLLs (StdUtils, System, WinShell and
 * the rest) to %TEMP% and loads them while it runs. electron-builder signs
 * the installer and every program it packages, and takes these from its
 * download cache exactly as they came, unsigned. With Smart App Control on,
 * Code Integrity refuses to load them (events 3033 and 3077, "did not meet
 * the Enterprise signing level") and the install ends half done: a shortcut
 * and no app. Found by FluidWallpapers in Windows Sandbox on 2026-11-30,
 * whose own build does the same (`scripts/package-direct.mjs`,
 * `signNsisPlugins`); FluidEQ's 2.6.0 went out built from that cache before
 * it was signed.
 *
 * So a signed release signs every plug-in in the cache that is not yet
 * signed by the publisher, with the same call and account the engine gets
 * (sign-engine.ts), before electron-builder packs any of them. The cache is
 * shared by every project on the machine, so a plug-in another build signed
 * already is kept. A machine that never made an installer has no cache:
 * `ensureNsisPluginsSigned` builds once to fetch it, then signs. Anything
 * left that Windows does not read as the publisher's stops the build.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

import {
  IAuthenticode,
  IEngineSigning,
  isSignedBy,
  prepareTrustedSigning,
  readAuthenticodes,
  signWithTrustedSigning,
} from './sign-engine';

/**
 * electron-builder's download cache, where it unpacks NSIS and its
 * resources: app-builder-lib 26.18.0's `getCacheDirectory` on Windows
 * (`util/electronGet.js`), which every `downloadBuilderToolset` extracts
 * under. Read the same way here, or the plug-ins signed are not the ones
 * packed.
 */
export const electronBuilderCacheRoot = (
  env: NodeJS.ProcessEnv,
  tmpdir: string = os.tmpdir(),
): string => {
  const override = env.ELECTRON_BUILDER_CACHE?.trim();
  if (override && path.win32.parse(override).root) {
    return override;
  }
  const localAppData = env.LOCALAPPDATA?.trim();
  const systemUser =
    localAppData?.toLowerCase().includes('\\windows\\system32\\') ||
    env.USERNAME?.trim().toLowerCase() === 'system';
  if (!localAppData || systemUser) {
    return path.win32.join(tmpdir, 'electron-builder-cache');
  }
  return path.win32.join(localAppData, 'electron-builder', 'Cache');
};

/**
 * Whether a file, by its path under the cache, is an NSIS plug-in: a DLL in
 * a `plugins` folder of an NSIS download (`nsis-3.0.4.1\…\Plugins\x86-unicode`,
 * `nsis-resources-3.4.1\…\plugins\x86-unicode`). Not the DLL in NSIS's `Bin`,
 * which runs on this machine while the installer is made and never ships,
 * nor anything of another toolset (winCodeSign's signing tools).
 */
export const isNsisPlugin = (pathUnderCache: string): boolean => {
  const [download = '', ...under] = pathUnderCache
    .split(/[\\/]/)
    .filter(Boolean);
  const name = under.pop() ?? '';
  return (
    /^nsis-/i.test(download) &&
    /\.dll$/i.test(name) &&
    under.some((folder) => folder.toLowerCase() === 'plugins')
  );
};

/**
 * The plain files under a folder, descending only into real folders.
 * `readdirSync`'s own `recursive` walks into junctions, which would sign
 * whatever a link in the cache points at.
 */
const plainFilesUnder = (folder: string): string[] =>
  fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const at = path.join(folder, entry.name);
    if (entry.isDirectory()) return plainFilesUnder(at);
    return entry.isFile() ? [at] : [];
  });

/** Every NSIS plug-in in the cache, as absolute paths. */
export const nsisPluginsIn = (cacheRoot: string): string[] =>
  fs.existsSync(cacheRoot)
    ? plainFilesUnder(cacheRoot).filter((file) =>
        isNsisPlugin(path.relative(cacheRoot, file)),
      )
    : [];

/** What signing the plug-ins needs from Windows and the signing account. */
export interface IPluginSigner {
  read: (files: string[]) => IAuthenticode[];
  prepare: () => void;
  sign: (file: string) => void;
}

export const trustedPluginSigner = (
  signing: IEngineSigning,
): IPluginSigner => ({
  read: readAuthenticodes,
  prepare: prepareTrustedSigning,
  sign: (file) => signWithTrustedSigning(file, signing),
});

export interface IPluginReport {
  /** Plug-ins in the cache, every one now signed by the publisher. */
  found: number;
  /** How many of them this run signed. */
  signedNow: number;
}

/**
 * Signs each plug-in Windows does not read as signed by `publisher`, then
 * reads them all again. Throws, naming each, if any is still not the
 * publisher's: a signed installer must never carry unsigned code.
 */
export const signNsisPlugins = (
  plugins: string[],
  publisher: string,
  signer: IPluginSigner,
): IPluginReport => {
  const notOurs = (files: string[]) => {
    const signatures = signer.read(files);
    return files.filter((_, at) => !isSignedBy(signatures[at], publisher));
  };
  const unsigned = notOurs(plugins);
  if (unsigned.length > 0) {
    signer.prepare();
    unsigned.forEach((file) => signer.sign(file));
  }
  const left = notOurs(plugins);
  if (left.length > 0) {
    throw new Error(
      `NSIS plug-ins left without the signature of "${publisher}":\n` +
        left.map((file) => `  - ${file}`).join('\n'),
    );
  }
  return { found: plugins.length, signedNow: unsigned.length };
};

/**
 * The plug-ins signed, fetching them first where the cache has none: one
 * build to make electron-builder download NSIS, then the signing. Throws when
 * that build fails, or leaves no plug-in behind, rather than packing an
 * installer whose plug-ins nobody looked at.
 */
export const ensureNsisPluginsSigned = (
  cacheRoot: string,
  findPlugins: (cacheRoot: string) => string[],
  buildOnce: () => boolean,
  sign: (plugins: string[]) => IPluginReport,
): IPluginReport => {
  let plugins = findPlugins(cacheRoot);
  if (plugins.length === 0) {
    if (!buildOnce()) {
      throw new Error(
        'The build that fetches NSIS for its plug-ins to be signed failed.',
      );
    }
    plugins = findPlugins(cacheRoot);
  }
  if (plugins.length === 0) {
    throw new Error(
      `No NSIS plug-ins in ${cacheRoot} to sign, even after a build: the ` +
        'installer would carry plug-ins nobody signed.',
    );
  }
  return sign(plugins);
};

/**
 * The plug-ins signed for a build about to pack an installer, with
 * electron-builder's own cache and the account's real signer. Where there is
 * no cache yet, the build that fetches it is a plain `pnpm package`,
 * unsigned: it is only there to make electron-builder download NSIS, and the
 * real build replaces everything it made, so it spends no signatures.
 */
export const signNsisPluginsBeforePackaging = (
  signing: IEngineSigning,
  pnpm: { command: string; prefix: string[] },
): IPluginReport =>
  ensureNsisPluginsSigned(
    electronBuilderCacheRoot(process.env),
    nsisPluginsIn,
    () =>
      spawnSync(pnpm.command, [...pnpm.prefix, 'package'], {
        stdio: 'inherit',
      }).status === 0,
    (plugins) =>
      signNsisPlugins(
        plugins,
        signing.publisherName,
        trustedPluginSigner(signing),
      ),
  );

export const describePluginReport = (
  { found, signedNow }: IPluginReport,
  publisher: string,
): string =>
  `NSIS plug-ins: all ${found} signed by "${publisher}" (${signedNow} signed now).`;
