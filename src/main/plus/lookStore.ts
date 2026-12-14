/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAccountConfig } from '../../common/accountConfig';
import type { IDiskCache } from './boundedDiskCache';
import type { IAccountSession } from '../account/session';
import type { IEntitlement } from '../account/entitlement';
import { readLookPack, type ILookPack } from '../../common/lookPack';
import {
  lookBuyFailureOf,
  lookIsTheirs,
  lookPreviewItem,
  parseLookListing,
  type ILookListing,
  type ILookStore,
  type TLookBuyOutcome,
  type TLookStoreOutcome,
} from '../../common/lookStore';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import type { TSceneMediaItem, TSceneMediaOutcome } from './sceneMediaApi';

/**
 * THE STORE'S LOOKS, FOR ONE ACCOUNT (premium 0156). The listing is the
 * server's; a pack's file is asked for only once it is the account's
 * (bought, given, or in the Plus it has from the look's date: premium 0158), its
 * signature checked with FluidEQ's own key before it is read, and kept
 * encrypted with the account's id so it draws without a connection
 * (Ivan, 2026-12-11: "those will be stored in the server never the
 * sources").
 */

/** What is kept on the computer: one account's listing and its packs' files, as signed. */
export interface ILookStoreRecord {
  userId: string;
  listing: ILookListing[];
  /** The signed payload of each pack the account has, by id. */
  files: Record<string, { version: number; text: string }>;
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
      typeof file.text === 'string',
  );

/** A pack's file and a picture are each a few hundred kilobytes at most. */
const MAX_FILE_BYTES = 1_100_000;
const MAX_PREVIEW_BYTES = 700_000;
/** Pictures kept in memory for the Store, newest last. */
const MAX_PREVIEWS = 48;

export interface ILookStoreService {
  /** What is known now, for the account signed in; undefined before the first answer. */
  known(): ILookStore | undefined;
  refreshNow(): Promise<TLookStoreOutcome>;
  buy(packId: string, price: number): Promise<TLookBuyOutcome>;
  /** One Store picture, as a data URL, or undefined while it cannot be had. */
  preview(packId: string, sha12: string): Promise<string | undefined>;
  /** Drop the in-memory previews; the disk cache keeps its copies. */
  clearPreviews(): void;
  subscribe(listener: () => void): () => void;
}

export interface ILookStoreDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  /** Whether the account has Plus, which opens the looks that have joined it. */
  entitlement: Pick<IEntitlement, 'status' | 'subscribe'>;
  store: IEncryptedJsonStore<ILookStoreRecord>;
  verify: (envelope: IScenePackEnvelope) => string | undefined;
  media: (
    auth: IGalleryAuth,
    item: TSceneMediaItem,
    maxBytes: number,
  ) => Promise<TSceneMediaOutcome>;
  /** After a buy, the credits' balance has moved: the scene store asks again. */
  onSpent?: () => void;
  /**
   * Where Store pictures are kept between sessions (`lookPreviewDiskCache`).
   * A picture is named by its pack and the first twelve hex of its own
   * hash, so a file kept is never out of date: a new picture has a new
   * name. Without one, every session fetched every card it showed again.
   */
  previewDisk?: IDiskCache;
  fetchImpl?: typeof fetch;
}

const refusalWord = async (response: Response): Promise<unknown> => {
  try {
    const body: unknown = await response.json();
    return isRecord(body) ? body.message : undefined;
  } catch {
    return undefined;
  }
};

export const createLookStore = ({
  config,
  session,
  entitlement,
  store,
  verify,
  media,
  onSpent,
  previewDisk,
  fetchImpl = fetch,
}: ILookStoreDeps): ILookStoreService => {
  let record: ILookStoreRecord | undefined;
  let loaded = false;
  let inFlight: Promise<TLookStoreOutcome> | undefined;
  const listeners = new Set<() => void>();
  const previews = new Map<string, string>();
  // Bumped by clearPreviews(): a picture fetched before the eviction must not
  // be put back into the cache that was just dropped.
  let previewsGeneration = 0;

  const accountId = () => session.state().identity?.id;
  const plusMember = () =>
    accountId() !== undefined && entitlement.status().state !== 'none';
  /** Plus as it was when the server was last asked: a change asks again. */
  let askedAsMember = false;

  const stored = () => {
    if (!loaded && store.available()) {
      record = store.read();
      loaded = true;
    }
    return record;
  };

  /** A kept file, read again: a pack this app can no longer draw is simply left out. */
  const packsOf = (files: ILookStoreRecord['files']): ILookPack[] =>
    Object.values(files).flatMap(({ text }) => {
      const read = readLookPack(text);
      return read.ok ? [read.pack] : [];
    });

  /** The kept files a newer FluidEQ draws: this one names them and wears the plain look. */
  const newerOf = (files: ILookStoreRecord['files']): string[] =>
    Object.entries(files).flatMap(([id, { text }]) => {
      const read = readLookPack(text);
      return !read.ok && read.reason === 'too-new' ? [id] : [];
    });

  /**
   * What the window is told. Only the files of looks the account may wear now
   * are read: one Plus gave is kept on disk until the server is asked again,
   * but goes the moment Plus ends, connected or not.
   */
  const storeOf = (
    listing: ILookStore['listing'],
    files: ILookStoreRecord['files'],
  ): ILookStore => {
    const member = plusMember();
    const now = Date.now();
    const theirs = new Set(
      listing
        .filter((look) => lookIsTheirs(look, member, now))
        .map(({ id }) => id),
    );
    const wearable = Object.fromEntries(
      Object.entries(files).filter(([id]) => theirs.has(id)),
    );
    return {
      listing,
      packs: packsOf(wearable),
      newer: newerOf(wearable),
      plusMember: member,
    };
  };

  const known = (): ILookStore | undefined => {
    const current = stored();
    const id = accountId();
    return current && id && current.userId === id
      ? storeOf(current.listing, current.files)
      : undefined;
  };

  const authFor = async (userId: string): Promise<IGalleryAuth | undefined> => {
    try {
      const accessToken = await session.accessToken();
      return accessToken && accountId() === userId
        ? { config, accessToken, fetchImpl }
        : undefined;
    } catch {
      return undefined;
    }
  };

  /** One owned pack's signed payload: from R2, or the database where R2 has not got it. */
  const download = async (
    auth: IGalleryAuth,
    packId: string,
  ): Promise<string | undefined> => {
    const outcome = await media(auth, { lookPack: packId }, MAX_FILE_BYTES);
    let envelope: unknown;
    if (outcome.kind === 'bytes') {
      try {
        envelope = JSON.parse(Buffer.from(outcome.bytes).toString('utf8'));
      } catch {
        return undefined;
      }
    } else if (outcome.kind === 'fallback') {
      const response = await rpc(auth, 'look_pack_file', { p_pack: packId });
      if (!response.ok) {
        return undefined;
      }
      envelope = await response.json();
    } else {
      return undefined;
    }
    if (!isScenePackEnvelope(envelope)) {
      return undefined;
    }
    const text = verify(envelope);
    // Signed by FluidEQ, and the pack it says it is: anything else is never kept.
    if (text === undefined) {
      return undefined;
    }
    // A pack too new for this app is kept all the same, so a newer FluidEQ
    // draws it without fetching it again; it must still say it is this one.
    const read = readLookPack(text);
    if (read.ok) {
      return read.pack.id === packId ? text : undefined;
    }
    return read.reason === 'too-new' && 'id' in read && read.id === packId
      ? text
      : undefined;
  };

  const adopt = (next: ILookStoreRecord) => {
    const before = record ? JSON.stringify(record) : undefined;
    record = next;
    loaded = true;
    if (before !== JSON.stringify(next)) {
      if (store.available()) {
        store.write(next);
      }
      listeners.forEach((listener) => listener());
    }
  };

  const ask = async (userId: string): Promise<TLookStoreOutcome> => {
    const auth = await authFor(userId);
    if (!auth) {
      return { ok: false, reason: 'signed-out' };
    }
    let response: Response;
    try {
      response = await rpc(auth, 'look_packs', {});
    } catch {
      return { ok: false, reason: 'offline' };
    }
    if (response.status === 401) {
      return { ok: false, reason: 'signed-out' };
    }
    // A server from before 0156 has no such function: there are no looks to show.
    if (response.status === 404) {
      return { ok: false, reason: 'unavailable' };
    }
    if (!response.ok) {
      return { ok: false, reason: 'server' };
    }
    const listing = parseLookListing(await response.json());
    askedAsMember = plusMember();
    const kept = stored()?.userId === userId ? (stored()?.files ?? {}) : {};
    // One pack after another, never all at once: a new computer fetches its
    // handful inside the server's daily fence, and a failure keeps the copy
    // already here.
    const files = await listing
      .filter((look) => lookIsTheirs(look, askedAsMember, Date.now()))
      .reduce<Promise<ILookStoreRecord['files']>>(async (prior, pack) => {
        const done = await prior;
        const have = kept[pack.id];
        if (have && have.version >= pack.version) {
          return { ...done, [pack.id]: have };
        }
        const text = await download(auth, pack.id);
        if (text !== undefined) {
          return { ...done, [pack.id]: { version: pack.version, text } };
        }
        return have ? { ...done, [pack.id]: have } : done;
      }, Promise.resolve({}));
    if (accountId() !== userId) {
      return { ok: false, reason: 'signed-out' };
    }
    adopt({ userId, listing, files });
    return { ok: true, store: storeOf(listing, files) };
  };

  const refreshNow = (): Promise<TLookStoreOutcome> => {
    const userId = accountId();
    if (!userId) {
      return Promise.resolve({ ok: false, reason: 'signed-out' });
    }
    inFlight ??= ask(userId).finally(() => {
      inFlight = undefined;
    });
    return inFlight;
  };

  const buy = async (
    packId: string,
    price: number,
  ): Promise<TLookBuyOutcome> => {
    const userId = accountId();
    const auth = userId ? await authFor(userId) : undefined;
    if (!userId || !auth) {
      return { ok: false, reason: 'signed-out' };
    }
    let response: Response;
    try {
      response = await rpc(auth, 'buy_look_pack', {
        p_pack: packId,
        p_price: price,
      });
    } catch {
      return { ok: false, reason: 'offline' };
    }
    if (!response.ok) {
      if (response.status === 404) {
        return { ok: false, reason: 'unavailable' };
      }
      return {
        ok: false,
        reason: lookBuyFailureOf(await refusalWord(response)),
      };
    }
    const answer: unknown = await response.json();
    onSpent?.();
    await refreshNow();
    return {
      ok: true,
      balance:
        isRecord(answer) && typeof answer.balance === 'number'
          ? answer.balance
          : 0,
    };
  };

  // Plus starting or ending changes which looks are the account's. Ending:
  // the files Plus gave are deleted from this computer at once, connected or
  // not (the terms say so). Either way the window is told from what is kept,
  // and the server asked again for the files Plus now opens.
  entitlement.subscribe(() => {
    if (plusMember() === askedAsMember) {
      return;
    }
    const current = stored();
    if (current && !plusMember()) {
      const owned = new Set(
        current.listing.filter(({ owned }) => owned).map(({ id }) => id),
      );
      adopt({
        ...current,
        files: Object.fromEntries(
          Object.entries(current.files).filter(([id]) => owned.has(id)),
        ),
      });
    }
    listeners.forEach((listener) => listener());
    if (accountId() !== undefined) {
      refreshNow().catch(() => undefined);
    }
  });

  const preview = async (
    packId: string,
    sha12: string,
  ): Promise<string | undefined> => {
    const key = lookPreviewItem(packId, sha12);
    const startedAt = previewsGeneration;
    const cached = previews.get(key);
    if (cached !== undefined) {
      return cached;
    }
    // From disk first: a picture seen in an earlier session is not asked of
    // the server again (Ivan, 2026-12-13: "are we caching the elements like
    // in scenes to free the server each time user navigates to the page?").
    let bytes = await previewDisk?.read(key).catch(() => undefined);
    if (!bytes) {
      const userId = accountId();
      const auth = userId ? await authFor(userId) : undefined;
      if (!auth) {
        return undefined;
      }
      const outcome = await media(
        auth,
        { lookPreview: key },
        MAX_PREVIEW_BYTES,
      );
      if (outcome.kind !== 'bytes') {
        return undefined;
      }
      ({ bytes } = outcome);
      previewDisk?.write(key, bytes).catch(() => undefined);
    }
    const url = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
    if (startedAt === previewsGeneration) {
      previews.set(key, url);
      if (previews.size > MAX_PREVIEWS) {
        const oldest = previews.keys().next().value;
        if (oldest !== undefined) {
          previews.delete(oldest);
        }
      }
    }
    return url;
  };

  return {
    known,
    refreshNow,
    buy,
    preview,
    clearPreviews: () => {
      previewsGeneration += 1;
      previews.clear();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
