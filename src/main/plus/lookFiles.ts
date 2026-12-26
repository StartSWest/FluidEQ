/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import fs from 'fs';
import path from 'path';
import { LOOK_PACK_ID } from '../../common/lookPack';

/**
 * THE SIGNED FILES OF THE LOOKS AN ACCOUNT HAS HERE, each in a file of its
 * own, encrypted, and read when somebody wants that look.
 *
 * They were all in one, the listing with them: 28 MB of text for 68 looks
 * (2026-12-25), held whole in main, read again whole for every word to the
 * window, and encrypted and written whole for each look that came. One look
 * brought to that computer stopped main for more than half a second, and a
 * theme whose pages were renewed stopped it once per look.
 */

export interface ILookFiles {
  /** The signed payload kept for this look at this version, if it is here. */
  read(id: string, version: number): Promise<string | undefined>;
  /**
   * Keeps it. Never fails: what cannot be written (no safe storage, a full
   * disk) is held in memory, as long as FluidEQ is open.
   */
  write(id: string, version: number, text: string): Promise<void>;
  /** Deletes every look's file but these: Plus that ended, another account. */
  keepOnly(ids: ReadonlySet<string>): Promise<void>;
}

/** How the bytes on disk are made safe (`safeStorage`), or that they cannot be. */
export interface ILookFileCipher {
  available(): boolean;
  encrypt(text: string): Buffer;
  decrypt(bytes: Buffer): string;
}

const EXTENSION = '.look';

interface IKeptFile {
  id: string;
  version: number;
  text: string;
}

const isKeptFile = (value: unknown): value is IKeptFile =>
  typeof value === 'object' &&
  value !== null &&
  'id' in value &&
  typeof value.id === 'string' &&
  'version' in value &&
  typeof value.version === 'number' &&
  'text' in value &&
  typeof value.text === 'string';

export const createLookFiles = (
  dir: string,
  cipher: ILookFileCipher,
  logger?: { warn(message: string): void },
): ILookFiles => {
  /** What could not be written, until FluidEQ closes. */
  const held = new Map<string, IKeptFile>();
  /** One thing at a time per look: a file is never read half written. */
  const turns = new Map<string, Promise<unknown>>();

  const inTurn = <T>(id: string, run: () => Promise<T>): Promise<T> => {
    const turn = (turns.get(id) ?? Promise.resolve()).then(run, run);
    turns.set(id, turn);
    const over = () => {
      if (turns.get(id) === turn) {
        turns.delete(id);
      }
    };
    turn.then(over, over);
    return turn;
  };

  const fileOf = (id: string) => path.join(dir, `${id}${EXTENSION}`);

  const readKept = async (id: string): Promise<IKeptFile | undefined> => {
    if (!cipher.available()) {
      return undefined;
    }
    try {
      const kept: unknown = JSON.parse(
        cipher.decrypt(await fs.promises.readFile(fileOf(id))),
      );
      return isKeptFile(kept) && kept.id === id ? kept : undefined;
    } catch {
      // Not here, or not this computer's to open: it is fetched again.
      return undefined;
    }
  };

  const writeKept = async (kept: IKeptFile) => {
    const file = fileOf(kept.id);
    // Written beside it and renamed over it, so a crash half way leaves the
    // one before whole.
    const temporary = `${file}.tmp`;
    await fs.promises.mkdir(dir, { recursive: true });
    try {
      await fs.promises.writeFile(
        temporary,
        cipher.encrypt(JSON.stringify(kept)),
        { mode: 0o600 },
      );
      await fs.promises.rename(temporary, file);
    } catch (error) {
      await fs.promises.rm(temporary, { force: true });
      throw error;
    }
  };

  return {
    read: (id, version) =>
      inTurn(id, async () => {
        const kept = held.get(id) ?? (await readKept(id));
        return kept?.version === version ? kept.text : undefined;
      }),
    write: (id, version, text) =>
      inTurn(id, async () => {
        const kept = { id, version, text };
        // An id names a file here, and it came from a server.
        if (LOOK_PACK_ID.test(id) && cipher.available()) {
          try {
            await writeKept(kept);
            held.delete(id);
            return;
          } catch (error) {
            logger?.warn(
              `Look pack ${id} could not be kept on this computer: ${String(error)}`,
            );
          }
        }
        held.set(id, kept);
      }),
    keepOnly: async (ids) => {
      [...held.keys()]
        .filter((id) => !ids.has(id))
        .forEach((id) => held.delete(id));
      const names = await fs.promises.readdir(dir).catch(() => []);
      await Promise.all(
        names
          .filter((name) => name.endsWith(EXTENSION))
          .map((name) => name.slice(0, -EXTENSION.length))
          .filter((id) => !ids.has(id))
          .map((id) =>
            inTurn(id, () => fs.promises.rm(fileOf(id), { force: true })),
          ),
      );
    },
  };
};
