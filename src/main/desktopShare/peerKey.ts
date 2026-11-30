import { randomBytes as nodeRandomBytes } from 'node:crypto';
import * as nodeFs from 'node:fs';
import { join } from 'node:path';
import {
  FLUIDWALLPAPERS_PACKAGE_FAMILIES,
  type IShareLogger,
} from '../../common/desktopShare/protocol';
import type { TRandomBytes } from './peerCrypto';

/**
 * The per-user secret both apps prove they know before anything else is
 * said (spec §5.2): `%LOCALAPPDATA%\IvancoSoftware\DesktopSharing\peer.key`,
 * 32 random bytes as exactly 64 lowercase hex characters. It also names the
 * pipe (`pipeName.ts`). The folder keeps the profile's own access rules (the
 * user, SYSTEM, Administrators).
 *
 * **The key is FluidWallpapers'** (spec §5.2.4): its reader is made with
 * `owner: true`, and only that reader makes or mends the file:
 * - **made once, atomically**: a temporary file is written, then hard-linked
 *   to `peer.key`, which fails if a second copy got there first; then the
 *   file is read, so every copy uses whichever key won;
 * - **a key that is not exactly 64 hex characters is replaced** (a
 *   temporary file renamed over it), said once in the log.
 *
 * FluidEQ's reader (`owner: false`) only reads: no file, or one that is not
 * a key, means no peer, and nothing is written. Both read the key fresh for
 * every round, never cached, so a key replaced on disk heals at the next
 * connection.
 *
 * **Where the key really is** (spec §5.2.1). A packaged FluidWallpapers (the
 * Store's MSIX) writes its new files under `%LOCALAPPDATA%` into its
 * package's own `LocalCache`, which only it sees at the usual path. So
 * FluidWallpapers reads and writes at the usual path, as always, and
 * FluidEQ looks in each package's `LocalCache` first, then at the usual path
 * (an unpackaged FluidWallpapers, development): `peerKeyReadFolders`.
 *
 * SHARED WITH FLUIDEQ: copied byte for byte into FluidEQ at the same path.
 * Node only; no Electron.
 */

export const PEER_KEY_FILE = 'peer.key';

/** The key's folder under `%LOCALAPPDATA%`. */
export const peerKeyFolder = (localAppData: string): string =>
  join(localAppData, 'IvancoSoftware', 'DesktopSharing');

/**
 * Every folder FluidWallpapers' key may really be in, for a reader
 * (FluidEQ), in the order to try: where Windows puts each packaged
 * FluidWallpapers' files (`Packages\<family>\LocalCache\Local\…`), then the
 * usual folder.
 */
export const peerKeyReadFolders = (
  localAppData: string,
  families: readonly string[] = FLUIDWALLPAPERS_PACKAGE_FAMILIES,
): string[] => [
  ...families.map((family) =>
    join(
      localAppData,
      'Packages',
      family,
      'LocalCache',
      'Local',
      'IvancoSoftware',
      'DesktopSharing',
    ),
  ),
  peerKeyFolder(localAppData),
];

const KEY_TEXT = /^[0-9a-f]{64}$/;

/** The parts of `node:fs` used here, so tests can fake them. */
export interface IPeerKeyFs {
  mkdirSync(path: string, options: { recursive: true }): unknown;
  readFileSync(path: string, encoding: 'utf8'): string;
  writeFileSync(path: string, data: string, options: { flag: 'wx' }): void;
  linkSync(existing: string, link: string): void;
  renameSync(from: string, to: string): void;
  unlinkSync(path: string): void;
}

const errorCode = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error
    ? String((error as { code: unknown }).code)
    : undefined;

interface IPeerKeyDepsBase {
  fs?: IPeerKeyFs;
  randomBytes?: TRandomBytes;
  pid?: number;
  logger?: IShareLogger;
}

/** FluidWallpapers', which owns the key: makes it when there is none, mends one that is not a key. */
export interface IPeerKeyOwnerDeps extends IPeerKeyDepsBase {
  owner: true;
  /** The key's folder (`peerKeyFolder`). */
  folder: string;
}

/** FluidEQ's, which only reads: the first place that holds a key wins. */
export interface IPeerKeyReaderDeps extends IPeerKeyDepsBase {
  owner: false;
  /** Where to look, in order (`peerKeyReadFolders`). */
  folders: readonly string[];
}

/**
 * Reads the key, fresh at each call, as its 32 raw bytes. The owner first
 * makes it if there is none, or replaces it if it is not a key. Throws when
 * there is no key to read (for a reader: no place holds one, said once
 * until a key is found again) or the owner can neither read nor make it:
 * the caller then has no peer for this round.
 */
export function createPeerKeyReader(
  deps: IPeerKeyOwnerDeps | IPeerKeyReaderDeps,
): () => Buffer {
  return deps.owner ? ownerKey(deps) : foundKey(deps);
}

/** A reader's key: the first of `folders` holding one. Writes nothing. */
function foundKey({
  folders,
  fs = nodeFs,
  logger = console,
}: IPeerKeyReaderDeps): () => Buffer {
  let saidMissing = false;
  return () => {
    for (const folder of folders) {
      let text: string;
      try {
        text = fs.readFileSync(join(folder, PEER_KEY_FILE), 'utf8');
      } catch {
        // Not there, or not readable from this app: the next place.
        continue;
      }
      if (KEY_TEXT.test(text)) {
        saidMissing = false;
        return Buffer.from(text, 'hex');
      }
      // Not a key: its owner mends it at its next read. Look on.
    }
    if (!saidMissing) {
      saidMissing = true;
      logger.info(
        'Desktop sharing: no key yet (FluidWallpapers makes it when it runs)',
      );
    }
    throw new Error('There is no desktop-sharing key');
  };
}

/** The owner's key, in its one folder: made, or mended, when it must be. */
function ownerKey({
  folder,
  fs = nodeFs,
  randomBytes = nodeRandomBytes,
  pid = process.pid,
  logger = console,
}: IPeerKeyOwnerDeps): () => Buffer {
  const file = join(folder, PEER_KEY_FILE);
  let warnedCorrupt = false;

  const newKeyText = () =>
    Buffer.from(randomBytes(32)).toString('hex').toLowerCase();

  const temporary = () =>
    join(
      folder,
      `${PEER_KEY_FILE}.${pid}.${Buffer.from(randomBytes(6)).toString('hex')}.tmp`,
    );

  const removeQuietly = (path: string) => {
    try {
      fs.unlinkSync(path);
    } catch {
      // Already gone, or held for a moment: a stray .tmp file is harmless.
    }
  };

  /** Undefined when there is no file; the text otherwise. */
  const readText = (): string | undefined => {
    try {
      return fs.readFileSync(file, 'utf8');
    } catch (error) {
      if (errorCode(error) === 'ENOENT') {
        return undefined;
      }
      throw error;
    }
  };

  /** The first key: linked into place unless the other app's won. */
  const create = () => {
    fs.mkdirSync(folder, { recursive: true });
    const tmp = temporary();
    fs.writeFileSync(tmp, newKeyText(), { flag: 'wx' });
    try {
      fs.linkSync(tmp, file);
    } catch (error) {
      if (errorCode(error) !== 'EEXIST') {
        // A file system without hard links: a plain rename, which loses
        // the race guard only there.
        logger.warn(
          `Desktop sharing: could not link the key file (${String(error)}); renaming it instead`,
        );
        try {
          fs.renameSync(tmp, file);
          return;
        } catch (renameError) {
          removeQuietly(tmp);
          throw renameError;
        }
      }
    }
    removeQuietly(tmp);
  };

  /** A file that is not a key: a new one renamed over it. */
  const replace = () => {
    if (!warnedCorrupt) {
      warnedCorrupt = true;
      logger.warn('Desktop sharing: the key file was not a key; replacing it');
    }
    fs.mkdirSync(folder, { recursive: true });
    const tmp = temporary();
    fs.writeFileSync(tmp, newKeyText(), { flag: 'wx' });
    try {
      fs.renameSync(tmp, file);
    } catch (error) {
      removeQuietly(tmp);
      throw error;
    }
  };

  return () => {
    let text = readText();
    if (text === undefined) {
      create();
      text = readText();
    }
    if (text === undefined || !KEY_TEXT.test(text)) {
      replace();
      text = readText();
    }
    if (text === undefined || !KEY_TEXT.test(text)) {
      throw new Error('The desktop-sharing key could not be made');
    }
    return Buffer.from(text, 'hex');
  };
}

/**
 * The watcher `watchPeerKeyFolder` needs: `fs.watch`'s shape, and a way to
 * hear that it failed after it started (it stops by itself then).
 */
export type TWatchFolder = (
  folder: string,
  listener: (event: string, name: string | null) => void,
  onError: (error: Error) => void,
) => { close(): void };

/** `TWatchFolder` by Node's `fs.watch`, its later failure heard. */
export const watchWithNode: TWatchFolder = (folder, listener, onError) => {
  const watcher = nodeFs.watch(folder, (event, name) =>
    listener(event, name === null ? null : String(name)),
  );
  // The folder deleted under it, say: an unheard 'error' would end main.
  watcher.on('error', (error) => {
    watcher.close();
    onError(error);
  });
  return watcher;
};

/**
 * The key's owner (FluidWallpapers) hears the key change on disk, an event,
 * never a poll (spec §5.2.1): a mended key moves the pipe's name. Changes to
 * other files in the folder (the key's temporary files) are not told; a
 * change Windows cannot name the file of is, since it may be the key.
 * Returns the stop. A folder that cannot be watched, or a watch that fails
 * later (its folder deleted), is said once, and then nothing is heard.
 *
 * `fs.watch` needs the folder: read the key first (the owner's read makes
 * it), and watch again after the next good read if the watch stopped.
 */
export function watchPeerKeyFolder({
  folder,
  onChange,
  watch = watchWithNode,
  logger = console,
}: {
  folder: string;
  onChange: () => void;
  watch?: TWatchFolder;
  logger?: IShareLogger;
}): () => void {
  let watcher: { close(): void } | undefined;
  let stopped = false;
  const close = () => {
    stopped = true;
    try {
      watcher?.close();
    } catch {
      // Closed already.
    }
    watcher = undefined;
  };
  try {
    watcher = watch(
      folder,
      (_event, name) => {
        if (!stopped && (name === null || name === PEER_KEY_FILE)) {
          onChange();
        }
      },
      (error) => {
        if (!stopped) {
          logger.warn(
            `Desktop sharing: the key's folder is no longer watched (${String(error)})`,
          );
          close();
        }
      },
    );
  } catch (error) {
    logger.warn(
      `Desktop sharing: the key's folder cannot be watched (${String(error)})`,
    );
  }
  return close;
}
