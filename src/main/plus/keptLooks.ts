/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  lookIsTheirs,
  lookKey,
  type ILookListing,
  type ILookStore,
} from '../../common/lookStore';
import { readLookPack, type ILookPack } from '../../common/lookPack';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IDefaultLook } from './defaultLook';
import type { ILookFiles } from './lookFiles';

/**
 * THE LOOKS AN ACCOUNT HAS ON THIS COMPUTER: the server's listing as it was
 * last given, and which signed files are here. What it says of them is always
 * for the account signed in now, with the Plus it has now. The server is
 * `lookStore.ts`'s to ask.
 *
 * A pack is read from its file when somebody wants it, and the window is sent
 * only the ones it does not have (`ILookStore.here`).
 */

/** A look whose signed file is on this computer (`lookFiles.ts`). */
export interface IKeptLook {
  version: number;
  /** A newer FluidEQ draws it: asked again when the app starts. */
  isNewer?: true;
  /** Its file, in a record from before the files had files of their own. */
  text?: string;
}

/** What is kept on the computer: one account's listing, and which files are here. */
export interface ILookStoreRecord {
  userId: string;
  listing: ILookListing[];
  files: Record<string, IKeptLook>;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isLookStoreRecord = (value: unknown): value is ILookStoreRecord =>
  isRecord(value) &&
  typeof value.userId === 'string' &&
  Array.isArray(value.listing) &&
  isRecord(value.files) &&
  Object.values(value.files).every(
    (file) =>
      isRecord(file) &&
      typeof file.version === 'number' &&
      (file.text === undefined || typeof file.text === 'string'),
  );

/**
 * Packs read from their files and kept in memory: the one worn and the one
 * coming, whose pages are asked for by the ten, each asking for its pack.
 */
const MAX_READ = 2;

/**
 * A pack by the version the server lists it at, which is how main and the
 * window name what each has: a file that said another of itself would be
 * asked for again at every word between them.
 */
const atVersion = (pack: ILookPack, version: number): ILookPack =>
  pack.version === version ? pack : { ...pack, version };

export interface IKeptLooks {
  /** The listing and the files here, whoever they were for. */
  record(): ILookStoreRecord | undefined;
  known(): ILookStore | undefined;
  pack(packId: string): Promise<ILookPack | undefined>;
  /** What the window is told when it asks, with the packs not among `have`. */
  storeFor(have: readonly string[]): Promise<ILookStore | undefined>;
  /** The record from here on, written and told where it says anything new. */
  adopt(next: ILookStoreRecord, came?: ILookPack): void;
  /** Puts one file among them, if the look is still theirs; whether it is. */
  keep(
    userId: string,
    packId: string,
    version: number,
    file: { text: string; pack?: ILookPack },
  ): Promise<boolean>;
  subscribe(listener: (came?: ILookPack) => void): () => void;
  /** Says so though the record is as it was: Plus began or ended. */
  announce(): void;
}

export interface IKeptLooksDeps {
  accountId: () => string | undefined;
  plusMember: () => boolean;
  store: IEncryptedJsonStore<ILookStoreRecord>;
  files: ILookFiles;
  defaultLook?: Pick<IDefaultLook, 'keep'>;
  logger?: { warn(message: string): void };
}

export const createKeptLooks = ({
  accountId,
  plusMember,
  store,
  files,
  defaultLook,
  logger,
}: IKeptLooksDeps): IKeptLooks => {
  let record: ILookStoreRecord | undefined;
  let loaded = false;
  const listeners = new Set<(came?: ILookPack) => void>();

  /**
   * Gives the files of a record from before each had its own one each, and
   * writes the record without them once all have theirs: cut off half way, it
   * begins again from the record. A look asked for meanwhile waits its turn
   * behind its own file being written (`lookFiles.ts`).
   */
  const giveFiles = async (old: ILookStoreRecord) => {
    await Promise.all(
      Object.entries(old.files).map(([id, { version, text }]) =>
        text === undefined ? undefined : files.write(id, version, text),
      ),
    );
    if (record) {
      store.write(record);
    }
  };

  /** Deletes the files of the looks a record no longer says are here. */
  const deleteOthers = ({ files: mine }: ILookStoreRecord) => {
    files.keepOnly(new Set(Object.keys(mine))).catch((error: unknown) => {
      logger?.warn(`A look's file was not deleted: ${String(error)}`);
    });
  };

  const stored = () => {
    if (!loaded && store.available()) {
      const read = store.read();
      loaded = true;
      record = read && {
        ...read,
        files: Object.fromEntries(
          Object.entries(read.files).map(([id, { version, isNewer }]) => [
            id,
            { version, ...(isNewer ? { isNewer } : {}) },
          ]),
        ),
      };
      if (
        read &&
        Object.values(read.files).some(({ text }) => text !== undefined)
      ) {
        giveFiles(read).catch((error: unknown) => {
          logger?.warn(`The looks' files could not be given: ${String(error)}`);
        });
      }
      if (record) {
        // One written as FluidEQ closed, and never said here.
        deleteOthers(record);
      }
    }
    return record;
  };

  const adopt = (next: ILookStoreRecord, came?: ILookPack) => {
    const before = record;
    record = next;
    loaded = true;
    if (before && JSON.stringify(before) === JSON.stringify(next)) {
      return;
    }
    if (store.available()) {
      store.write(next);
    }
    if (
      before &&
      Object.keys(before.files).some((id) => next.files[id] === undefined)
    ) {
      deleteOthers(next);
    }
    listeners.forEach((listener) => listener(came));
  };

  /**
   * The looks the account may wear now whose files are here. One Plus gave is
   * kept on disk until the server is asked again, but goes the moment Plus
   * ends, connected or not.
   */
  const wearable = (): [string, IKeptLook][] => {
    const current = stored();
    const id = accountId();
    if (!current || !id || current.userId !== id) {
      return [];
    }
    const member = plusMember();
    const now = Date.now();
    return current.listing.flatMap((look): [string, IKeptLook][] => {
      const kept = current.files[look.id];
      return kept && lookIsTheirs(look, member, now) ? [[look.id, kept]] : [];
    });
  };

  const known = (): ILookStore | undefined => {
    const current = stored();
    const id = accountId();
    if (!current || !id || current.userId !== id) {
      return undefined;
    }
    const theirs = wearable();
    return {
      listing: current.listing,
      packs: [],
      here: theirs
        .filter(([, { isNewer }]) => !isNewer)
        .map(([packId, { version }]) => lookKey({ id: packId, version })),
      newer: theirs
        .filter(([, { isNewer }]) => isNewer)
        .map(([packId]) => packId),
      plusMember: plusMember(),
    };
  };

  /** What a file here turned out to be, said in the record. */
  const mark = (packId: string, version: number, next?: IKeptLook) => {
    const current = stored();
    if (current?.files[packId]?.version !== version) {
      return;
    }
    const { [packId]: _was, ...others } = current.files;
    adopt({
      ...current,
      files: next ? { ...others, [packId]: next } : others,
    });
  };

  const reads = new Map<string, Promise<ILookPack | undefined>>();
  /** Looks a newer FluidEQ draws, found so by this one: not read again. */
  const seenNewer = new Set<string>();

  /**
   * A kept file, read again each time it is wanted: a pack this app can no
   * longer draw is simply left out, and one whose file is gone is forgotten,
   * so that it is fetched when somebody asks for it.
   */
  const readKept = async (
    packId: string,
    version: number,
  ): Promise<ILookPack | undefined> => {
    const text = await files.read(packId, version);
    if (text === undefined) {
      mark(packId, version);
      return undefined;
    }
    const read = readLookPack(text);
    if (read.ok) {
      if (stored()?.files[packId]?.isNewer) {
        mark(packId, version, { version });
      }
      return atVersion(read.pack, version);
    }
    if (read.reason === 'too-new') {
      seenNewer.add(lookKey({ id: packId, version }));
      mark(packId, version, { version, isNewer: true });
    }
    return undefined;
  };

  const pack = async (packId: string): Promise<ILookPack | undefined> => {
    const kept = wearable().find(([id]) => id === packId)?.[1];
    if (!kept) {
      return undefined;
    }
    const key = lookKey({ id: packId, version: kept.version });
    const reading =
      reads.get(key) ??
      readKept(packId, kept.version).then((read) => {
        if (!read) {
          // Asked for again once its file has been fetched.
          reads.delete(key);
        }
        return read;
      });
    // The newest last, and the oldest let go.
    reads.delete(key);
    reads.set(key, reading);
    [...reads.keys()]
      .slice(0, -MAX_READ)
      .forEach((oldest) => reads.delete(oldest));
    return reading;
  };

  /**
   * What the window is told when it asks: what is known, and the packs it does
   * not have, read one after another so that main answers others in between.
   */
  const storeFor = async (
    have: readonly string[],
  ): Promise<ILookStore | undefined> => {
    const had = new Set(have);
    const packs = await wearable()
      .map(([id, { version }]) => ({ id, version }))
      .filter(
        (kept) => !had.has(lookKey(kept)) && !seenNewer.has(lookKey(kept)),
      )
      .reduce<Promise<ILookPack[]>>(async (before, { id, version }) => {
        const read = await before;
        const next = await readKept(id, version);
        return next ? [...read, next] : read;
      }, Promise.resolve([]));
    const now = known();
    const here = new Set(now?.here);
    // Plus may have ended, or a look been renewed, while they were read.
    return (
      now && { ...now, packs: packs.filter((one) => here.has(lookKey(one))) }
    );
  };

  /** Puts one file among those kept for this account, if the look is still theirs. */
  const keep = async (
    userId: string,
    packId: string,
    version: number,
    { text, pack: came }: { text: string; pack?: ILookPack },
  ): Promise<boolean> => {
    const lookOfTheirs = (): ILookListing | undefined => {
      const latest = stored();
      return latest?.userId === userId && accountId() === userId
        ? latest.listing.find(
            (look) =>
              look.id === packId &&
              lookIsTheirs(look, plusMember(), Date.now()),
          )
        : undefined;
    };
    const look = lookOfTheirs();
    if (!look) {
      return false;
    }
    // Kept before the window is told, which may ask for it at once.
    if (look.isDefault) {
      defaultLook?.keep({ id: packId, version, text });
    }
    await files.write(packId, version, text);
    const latest = stored();
    if (!latest || !lookOfTheirs()) {
      // Another account, or Plus ended, while it was being written.
      await files.keepOnly(new Set(Object.keys(latest?.files ?? {})));
      return false;
    }
    adopt(
      {
        ...latest,
        files: {
          ...latest.files,
          [packId]: { version, ...(came ? {} : { isNewer: true }) },
        },
      },
      came && atVersion(came, version),
    );
    return true;
  };

  return {
    record: stored,
    known,
    pack,
    storeFor,
    adopt,
    keep,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    announce: () => listeners.forEach((listener) => listener()),
  };
};
