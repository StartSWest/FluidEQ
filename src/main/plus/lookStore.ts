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
  type TLookFetchFailure,
  type TLookFetchOutcome,
  type TLookStoreOutcome,
} from '../../common/lookStore';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IDefaultLook } from './defaultLook';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import { keptPictureAddress } from './keptPictures';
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
/** Pictures no file could be kept for, held in memory, newest last. */
const MAX_PREVIEWS = 48;

export interface ILookStoreService {
  /** What is known now, for the account signed in; undefined before the first answer. */
  known(): ILookStore | undefined;
  /**
   * One look the account may wear now, read from its kept file alone:
   * `known` reads every file there is, and a theme's pages ask for each.
   */
  pack(packId: string): ILookPack | undefined;
  /** What a download is asked with, for the account signed in now. */
  auth(): Promise<IGalleryAuth | undefined>;
  refreshNow(): Promise<TLookStoreOutcome>;
  /**
   * Brings one look's file to this computer now: the look a page was opened
   * on, or Wear pressed on. Shared while it is on its way.
   */
  fetchPack(packId: string): Promise<TLookFetchOutcome>;
  buy(packId: string, price: number): Promise<TLookBuyOutcome>;
  /**
   * One Store picture, by the address of its kept file (`keptPictures.ts`) or,
   * where none could be kept, as a data URL; undefined while it cannot be had.
   */
  preview(packId: string, sha12: string): Promise<string | undefined>;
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
   * Where Store pictures are kept between sessions (`lookPreviewDiskCache`),
   * on the looks' shelf (`pictureShelfDir`): their addresses name files in it.
   * A picture is named by its pack and the first twelve hex of its own
   * hash, so a file kept is never out of date: a new picture has a new
   * name. Without one, every session fetched every card it showed again.
   */
  previewDisk?: IDiskCache;
  /** The default theme's file, which becomes this computer's base (`defaultLook.ts`). */
  defaultLook?: Pick<IDefaultLook, 'has' | 'keep'>;
  fetchImpl?: typeof fetch;
  /** Where a file that could not be brought here is told, with its reason. */
  logger?: { warn(message: string): void };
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
  defaultLook,
  fetchImpl = fetch,
  logger,
}: ILookStoreDeps): ILookStoreService => {
  let record: ILookStoreRecord | undefined;
  let loaded = false;
  let inFlight:
    { userId: string; answer: Promise<TLookStoreOutcome> } | undefined;
  const listeners = new Set<() => void>();
  const previews = new Map<string, string>();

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

  /** The look last read, by its file's own text: a page asks for it again. */
  let lastRead: { text: string; pack: ILookPack | undefined } | undefined;
  const pack = (packId: string): ILookPack | undefined => {
    const current = stored();
    const id = accountId();
    const look = current?.listing.find((one) => one.id === packId);
    const text = current?.files[packId]?.text;
    if (
      !look ||
      text === undefined ||
      id === undefined ||
      current?.userId !== id ||
      !lookIsTheirs(look, plusMember(), Date.now())
    ) {
      return undefined;
    }
    if (lastRead?.text !== text) {
      const read = readLookPack(text);
      lastRead = { text, pack: read.ok ? read.pack : undefined };
    }
    return lastRead.pack;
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
  ): Promise<{ text: string } | { reason: TLookFetchFailure }> => {
    const failed = { reason: 'failed' as const };
    let envelope: unknown;
    try {
      const outcome = await media(auth, { lookPack: packId }, MAX_FILE_BYTES);
      if (outcome.kind === 'paused' || outcome.kind === 'refused') {
        return { reason: outcome.kind };
      }
      if (outcome.kind === 'bytes') {
        envelope = JSON.parse(Buffer.from(outcome.bytes).toString('utf8'));
      } else {
        const response = await rpc(auth, 'look_pack_file', { p_pack: packId });
        if (!response.ok) {
          return response.status === 429 ? { reason: 'paused' } : failed;
        }
        envelope = await response.json();
      }
    } catch {
      return failed;
    }
    if (!isScenePackEnvelope(envelope)) {
      return failed;
    }
    const text = verify(envelope);
    // Signed by FluidEQ, and the pack it says it is: anything else is never kept.
    if (text === undefined) {
      return failed;
    }
    // A pack too new for this app is kept all the same, so a newer FluidEQ
    // draws it without fetching it again; it must still say it is this one.
    const read = readLookPack(text);
    if (read.ok) {
      return read.pack.id === packId ? { text } : failed;
    }
    return read.reason === 'too-new' && 'id' in read && read.id === packId
      ? { text }
      : failed;
  };

  const told = (packId: string, reason: TLookFetchFailure) => {
    logger?.warn(
      `Look pack ${packId} did not come to this computer: ${reason}`,
    );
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
    if (accountId() !== userId) {
      return { ok: false, reason: 'signed-out' };
    }
    // The listing is answered at once, with the files already here. It used
    // to wait for every file the account has, one after another: an account
    // with every look (Plus, an admin: 230) waited minutes on an empty Store,
    // and past the server's daily fence the files never came at all, so each
    // page said "Coming to this computer" for good (Ivan, 2026-12-16). A file
    // is now brought when it is wanted (`fetchPack`); only the ones here
    // that are not the version the server lists are renewed, after the answer.
    const theirs = listing.filter((look) =>
      lookIsTheirs(look, askedAsMember, Date.now()),
    );
    const kept = stored()?.userId === userId ? (stored()?.files ?? {}) : {};
    const files = Object.fromEntries(
      theirs.flatMap(({ id }) => (kept[id] ? [[id, kept[id]] as const] : [])),
    );
    adopt({ userId, listing, files });
    renewKept(userId, auth, theirs).catch(() => undefined);
    return { ok: true, store: storeOf(listing, files) };
  };

  /** Puts one file in the record kept for this account, if it is still theirs. */
  const keepFile = (
    userId: string,
    packId: string,
    version: number,
    text: string,
  ) => {
    const latest = stored();
    if (!latest || latest.userId !== userId || accountId() !== userId) {
      return false;
    }
    // Kept before the window is told, which may ask for it at once.
    if (
      latest.listing.some(({ id, isDefault }) => isDefault && id === packId)
    ) {
      defaultLook?.keep({ id: packId, version, text });
    }
    adopt({
      ...latest,
      files: { ...latest.files, [packId]: { version, text } },
    });
    return true;
  };

  /**
   * The files here that are not the version the server lists, one after
   * another, so a look's update reaches a computer that already wears it.
   * Another version, not only a higher one: an administrator is listed a look
   * in review ahead of everybody, and when that review is given up the
   * listing goes back to the version everybody has (premium 0173). A member's
   * listed version never goes down, so for them nothing changes. Stops at the
   * server's pause: the rest keep the copy they have.
   *
   * The default theme is brought though nobody pressed anything, first of
   * all: it is the computer's base (`defaultLook.ts`).
   */
  const renewKept = async (
    userId: string,
    auth: IGalleryAuth,
    theirs: readonly ILookListing[],
  ) => {
    const kept = stored()?.files ?? {};
    const standing = theirs.find(({ isDefault }) => isDefault);
    const isBaseOld =
      standing !== undefined &&
      defaultLook !== undefined &&
      !(await defaultLook.has(standing.id, standing.version));
    const here = standing && kept[standing.id];
    if (isBaseOld && here?.version === standing.version) {
      defaultLook.keep({ id: standing.id, ...here });
    }
    const stale = [
      ...(isBaseOld && here?.version !== standing.version ? [standing] : []),
      ...theirs.filter(
        (look) =>
          !(isBaseOld && look === standing) &&
          kept[look.id] !== undefined &&
          kept[look.id].version !== look.version,
      ),
    ];
    // One at a time, each after the one before, inside the server's daily
    // fence; its pause stops the rest, which keep the copy they have.
    await stale.reduce<Promise<boolean>>(async (going, look) => {
      if (!(await going)) {
        return false;
      }
      const got = await download(auth, look.id);
      if ('reason' in got) {
        told(look.id, got.reason);
        return got.reason !== 'paused';
      }
      return keepFile(userId, look.id, look.version, got.text);
    }, Promise.resolve(true));
  };

  const fetching = new Map<string, Promise<TLookFetchOutcome>>();

  const fetchPack = (packId: string): Promise<TLookFetchOutcome> => {
    const asked = fetching.get(packId);
    if (asked) {
      return asked;
    }
    const request = (async (): Promise<TLookFetchOutcome> => {
      const userId = accountId();
      if (!userId) {
        return { ok: false, reason: 'signed-out' };
      }
      let current = stored();
      if (current?.userId !== userId) {
        await refreshNow();
        current = stored();
      }
      const look = current?.listing.find(({ id }) => id === packId);
      if (!current || !look || !lookIsTheirs(look, plusMember(), Date.now())) {
        return { ok: false, reason: 'not-theirs' };
      }
      const have = current.files[packId];
      // The version listed, and no other (`renewKept` says why).
      if (have && have.version === look.version) {
        return { ok: true };
      }
      const auth = await authFor(userId);
      if (!auth) {
        return { ok: false, reason: 'signed-out' };
      }
      const got = await download(auth, packId);
      if ('reason' in got) {
        told(packId, got.reason);
        return { ok: false, reason: got.reason };
      }
      return keepFile(userId, packId, look.version, got.text)
        ? { ok: true }
        : { ok: false, reason: 'signed-out' };
    })().finally(() => {
      fetching.delete(packId);
    });
    fetching.set(packId, request);
    return request;
  };

  const refreshNow = (): Promise<TLookStoreOutcome> => {
    const userId = accountId();
    if (!userId) {
      return Promise.resolve({ ok: false, reason: 'signed-out' });
    }
    // Shared only while the same account asks: one signing in took up the
    // question of the one before, and was told it was signed out.
    if (inFlight?.userId !== userId) {
      const answer = ask(userId).finally(() => {
        if (inFlight?.answer === answer) {
          inFlight = undefined;
        }
      });
      inFlight = { userId, answer };
    }
    return inFlight.answer;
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
    // Its file at once, so Wear is there when the page says it is theirs.
    await fetchPack(packId);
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
        current.listing
          .filter(({ owned, isDefault }) => owned || isDefault)
          .map(({ id }) => id),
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
    const cached = previews.get(key);
    if (cached !== undefined) {
      return cached;
    }
    // From disk first: a picture seen in an earlier session is not asked of
    // the server again (Ivan, 2026-12-13: "are we caching the elements like
    // in scenes to free the server each time user navigates to the page?").
    if (await previewDisk?.read(key).catch(() => undefined)) {
      return keptPictureAddress('looks', key);
    }
    const userId = accountId();
    const auth = userId ? await authFor(userId) : undefined;
    if (!auth) {
      return undefined;
    }
    const outcome = await media(auth, { lookPreview: key }, MAX_PREVIEW_BYTES);
    if (outcome.kind !== 'bytes') {
      return undefined;
    }
    const { bytes } = outcome;
    const isKept = await previewDisk?.write(key, bytes).then(
      () => true,
      () => false,
    );
    // The file itself is checked as it is read: only a picture is pointed at.
    if (isKept && (await previewDisk?.read(key).catch(() => undefined))) {
      return keptPictureAddress('looks', key);
    }
    const url = `data:image/webp;base64,${Buffer.from(bytes).toString('base64')}`;
    previews.set(key, url);
    if (previews.size > MAX_PREVIEWS) {
      const oldest = previews.keys().next().value;
      if (oldest !== undefined) {
        previews.delete(oldest);
      }
    }
    return url;
  };

  return {
    known,
    pack,
    auth: async () => {
      const userId = accountId();
      return userId ? authFor(userId) : undefined;
    },
    refreshNow,
    fetchPack,
    buy,
    preview,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
