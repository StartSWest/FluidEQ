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
  parseLookListing,
  type ILookListing,
  type ILookStore,
  type TLookBuyOutcome,
  type TLookFetchFailure,
  type TLookFetchOutcome,
  type TLookStoreFailure,
  type TLookStoreOutcome,
} from '../../common/lookStore';
import {
  isScenePackEnvelope,
  type IScenePackEnvelope,
} from '../../common/scenePacks';
import { withLikes, type ILookLikes } from '../../common/lookLikes';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IDefaultLook } from './defaultLook';
import { createKeptLooks, type ILookStoreRecord } from './keptLooks';
import type { ILookFiles } from './lookFiles';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import { fetchMyLookLikes, sendLookLike } from './lookLikes';
import createLookPreviews from './lookPreviews';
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

/** A pack's file is a few hundred kilobytes at most. */
const MAX_FILE_BYTES = 1_100_000;
export interface ILookStoreService {
  /**
   * What is known now, for the account signed in, without any pack; undefined
   * before the first answer. It reads no file.
   */
  known(): ILookStore | undefined;
  /** One look the account may wear now, read from its kept file. */
  pack(packId: string): Promise<ILookPack | undefined>;
  /** What a download is asked with, for the account signed in now. */
  auth(): Promise<IGalleryAuth | undefined>;
  /** Asks the server, and answers with the packs that are not among `have` (`lookKey`). */
  refreshNow(have?: readonly string[]): Promise<TLookStoreOutcome>;
  /**
   * Brings one look's file to this computer now: the look a page was opened
   * on, or Wear pressed on. Shared while it is on its way.
   */
  fetchPack(packId: string): Promise<TLookFetchOutcome>;
  buy(packId: string, price: number): Promise<TLookBuyOutcome>;
  /** Likes a look or takes it back (premium 0216); undefined when it did not take. */
  like(packId: string, liked: boolean): Promise<ILookLikes | undefined>;
  /**
   * One Store picture, by the address of its kept file (`keptPictures.ts`) or,
   * where none could be kept, as a data URL; undefined while it cannot be had.
   */
  preview(packId: string, sha12: string): Promise<string | undefined>;
  /** Told of every change, with the pack of the look that came, when one did. */
  subscribe(listener: (came?: ILookPack) => void): () => void;
}

export interface ILookStoreDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  /** Whether the account has Plus, which opens the looks that have joined it. */
  entitlement: Pick<IEntitlement, 'status' | 'subscribe'>;
  store: IEncryptedJsonStore<ILookStoreRecord>;
  files: ILookFiles;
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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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
  files,
  verify,
  media,
  onSpent,
  previewDisk,
  defaultLook,
  fetchImpl = fetch,
  logger,
}: ILookStoreDeps): ILookStoreService => {
  let inFlight:
    | { userId: string; answer: Promise<TLookStoreFailure | undefined> }
    | undefined;

  const accountId = () => session.state().identity?.id;
  const plusMember = () =>
    accountId() !== undefined && entitlement.status().state !== 'none';
  const looks = createKeptLooks({
    accountId,
    plusMember,
    store,
    files,
    defaultLook,
    logger,
  });
  /** Plus as it was when the server was last asked: a change asks again. */
  let askedAsMember = false;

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
  ): Promise<
    { text: string; pack?: ILookPack } | { reason: TLookFetchFailure }
  > => {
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
      return read.pack.id === packId ? { text, pack: read.pack } : failed;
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

  /** The likes given and taken back since the listing was last asked for. */
  const answered = new Map<string, ILookLikes>();

  /** Asks the server for the listing: what went wrong, or nothing. */
  const ask = async (
    userId: string,
  ): Promise<TLookStoreFailure | undefined> => {
    const auth = await authFor(userId);
    if (!auth) {
      return 'signed-out';
    }
    let response: Response;
    let mine: ReadonlySet<string> | undefined;
    answered.clear();
    try {
      [response, mine] = await Promise.all([
        rpc(auth, 'look_packs', {}),
        fetchMyLookLikes(auth),
      ]);
    } catch {
      return 'offline';
    }
    if (response.status === 401) {
      return 'signed-out';
    }
    // A server from before 0156 has no such function: there are no looks to show.
    if (response.status === 404) {
      return 'unavailable';
    }
    if (!response.ok) {
      return 'server';
    }
    const listed = parseLookListing(await response.json());
    // Not answered which are theirs: the hearts stay lit as they were.
    const was = looks.record();
    const likedIds =
      mine ??
      new Set(
        (was?.userId === userId ? was.listing : [])
          .filter(({ liked }) => liked)
          .map(({ id }) => id),
      );
    const listing = listed.map((look) => {
      // A heart pressed while this was on its way was answered after it.
      const later = answered.get(look.id);
      if (later) {
        return withLikes(look, later);
      }
      return look.likes !== undefined && likedIds.has(look.id)
        ? { ...look, liked: true as const }
        : look;
    });
    askedAsMember = plusMember();
    if (accountId() !== userId) {
      return 'signed-out';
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
    const before = looks.record();
    const kept = before?.userId === userId ? before.files : {};
    looks.adopt({
      userId,
      listing,
      files: Object.fromEntries(
        theirs.flatMap(({ id }) => (kept[id] ? [[id, kept[id]] as const] : [])),
      ),
    });
    renewKept(userId, auth, theirs).catch(() => undefined);
    return undefined;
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
    const kept = looks.record()?.files ?? {};
    const standing = theirs.find(({ isDefault }) => isDefault);
    const isBaseOld =
      standing !== undefined &&
      defaultLook !== undefined &&
      !(await defaultLook.has(standing.id, standing.version));
    const here = standing && kept[standing.id];
    if (isBaseOld && here?.version === standing.version) {
      const text = await files.read(standing.id, standing.version);
      if (text !== undefined) {
        defaultLook.keep({
          id: standing.id,
          version: standing.version,
          text,
        });
      }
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
      return looks.keep(userId, look.id, look.version, got);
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
      let current = looks.record();
      if (current?.userId !== userId) {
        await refreshNow();
        current = looks.record();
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
      return (await looks.keep(userId, packId, look.version, got))
        ? { ok: true }
        : { ok: false, reason: 'signed-out' };
    })().finally(() => {
      fetching.delete(packId);
    });
    fetching.set(packId, request);
    return request;
  };

  const refreshNow = async (
    have: readonly string[] = [],
  ): Promise<TLookStoreOutcome> => {
    const userId = accountId();
    if (!userId) {
      return { ok: false, reason: 'signed-out' };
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
    const reason = await inFlight.answer;
    if (reason) {
      return { ok: false, reason };
    }
    const now = await looks.storeFor(have);
    return now && accountId() === userId
      ? { ok: true, store: now }
      : { ok: false, reason: 'signed-out' };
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

  const like = async (
    packId: string,
    liked: boolean,
  ): Promise<ILookLikes | undefined> => {
    const userId = accountId();
    const auth = userId ? await authFor(userId) : undefined;
    const answer = auth ? await sendLookLike(auth, packId, liked) : undefined;
    const current = looks.record();
    if (!answer || accountId() !== userId) {
      return undefined;
    }
    answered.set(packId, answer);
    if (current && current.userId === userId) {
      looks.adopt({
        ...current,
        listing: current.listing.map((look) =>
          look.id === packId ? withLikes(look, answer) : look,
        ),
      });
    }
    return answer;
  };

  // Plus starting or ending changes which looks are the account's. Ending:
  // the files Plus gave are deleted from this computer at once, connected or
  // not (the terms say so). Either way the window is told from what is kept,
  // and the server asked again for the files Plus now opens.
  entitlement.subscribe(() => {
    if (plusMember() === askedAsMember) {
      return;
    }
    const current = looks.record();
    if (current && !plusMember()) {
      const owned = new Set(
        current.listing
          .filter(({ owned, isDefault }) => owned || isDefault)
          .map(({ id }) => id),
      );
      looks.adopt({
        ...current,
        files: Object.fromEntries(
          Object.entries(current.files).filter(([id]) => owned.has(id)),
        ),
      });
    }
    looks.announce();
    if (accountId() !== undefined) {
      refreshNow().catch(() => undefined);
    }
  });

  return {
    known: looks.known,
    pack: looks.pack,
    auth: async () => {
      const userId = accountId();
      return userId ? authFor(userId) : undefined;
    },
    refreshNow,
    fetchPack,
    buy,
    like,
    preview: createLookPreviews({
      auth: async () => {
        const userId = accountId();
        return userId ? authFor(userId) : undefined;
      },
      media,
      disk: previewDisk,
    }),
    subscribe: looks.subscribe,
  };
};
