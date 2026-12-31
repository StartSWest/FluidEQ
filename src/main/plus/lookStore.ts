/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAccountConfig } from '../../common/accountConfig';
import type { IDiskCache } from './boundedDiskCache';
import type { IAccountSession } from '../account/session';
import type { IEntitlement } from '../account/entitlement';
import type { ILookPack } from '../../common/lookPack';
import {
  lookBuyFailureOf,
  lookIsTheirs,
  type ILookListing,
  type ILookStore,
  type TLookBuyFailure,
  type TLookBuyOutcome,
  type TLookFetchOutcome,
  type TLookStoreFailure,
  type TLookStoreOutcome,
} from '../../common/lookStore';
import { withLikes, type ILookLikes } from '../../common/lookLikes';
import type { IEncryptedJsonStore } from '../encryptedJsonStore';
import type { IDefaultLook } from './defaultLook';
import { createKeptLooks, type ILookStoreRecord } from './keptLooks';
import type { ILookFiles } from './lookFiles';
import type { IGalleryAuth } from './galleryAccess';
import { rpc } from './galleryApi';
import { isKeptRows, withLikeCounts, type IKeptRows } from './listingSince';
import { fetchMyLookLikes, sendLookLike } from './lookLikes';
import { isListingOld, looksMaxAge, WHOLE_LIST_AGES } from './lookListingAge';
import { askAllLooks, askNewLooks } from './lookListingAsk';
import { downloadLookPack, type ILookDownloadDeps } from './lookPackDownload';
import createLookPreviews from './lookPreviews';
import { renewKeptLooks } from './lookRenewal';

/**
 * THE STORE'S LOOKS, FOR ONE ACCOUNT (premium 0156). The listing is the
 * server's; a pack's file is asked for only once it is the account's
 * (bought, given, or in the Plus it has from the look's date: premium 0158), its
 * signature checked with FluidEQ's own key before it is read, and kept
 * encrypted with the account's id so it draws without a connection
 * (Ivan, 2026-12-11: "those will be stored in the server never the
 * sources").
 */

/** Refused because what this computer shows is no longer what is sold. */
const OUT_OF_DATE: readonly TLookBuyFailure[] = [
  'price-changed',
  'already-owned',
  'unknown-pack',
];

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
  /**
   * The listing with the packs that are not among `have` (`lookKey`): from
   * the copy here, or from the server once that is too old. `isInStore`: the
   * Store is on the screen, where an old one shows.
   */
  current(
    have?: readonly string[],
    isInStore?: boolean,
  ): Promise<TLookStoreOutcome>;
  /** The same, asked of the server whatever the age of the copy here. */
  refreshNow(have?: readonly string[]): Promise<TLookStoreOutcome>;
  /** Somebody is back at the machine: asks, if the copy here is too old. */
  refreshIfDue(): Promise<void>;
  /** The server's mark of the listing here (`serverListings.ts`), if it has one. */
  held(): number | undefined;
  /** The server says the listing is at `mark`: whether it is had now. */
  ask(mark: number): Promise<boolean>;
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

export interface ILookStoreDeps extends ILookDownloadDeps {
  config: IAccountConfig;
  session: Pick<IAccountSession, 'state' | 'accessToken'>;
  /** Whether the account has Plus, which opens the looks that have joined it. */
  entitlement: Pick<IEntitlement, 'status' | 'subscribe'>;
  store: IEncryptedJsonStore<ILookStoreRecord>;
  files: ILookFiles;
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
  /** This FluidEQ: a listing another one read is asked for again. */
  appVersion: string;
  /** Whether the account is FluidEQ's own maker (`LOOKS_FOR_MAKER_MS`). */
  isMaker?: () => boolean;
  /** Whether the listing here is the one the server last spoke of (`serverListings.ts`). */
  isTold?: () => boolean;
  now?: () => number;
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
  appVersion,
  isMaker = () => false,
  isTold = () => false,
  now = Date.now,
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
  /** Plus as it was when the listing was last answered: a change asks again. */
  let askedAsMember = false;

  /** The account whose files here were last held to its listing. */
  let renewedFor: string | undefined;
  /** The account this run has asked for: a launch and a sign-in always ask. */
  let askedFor: string | undefined;
  /** This server cannot say what is new; it is not asked that again this run. */
  let isWholeOnly = false;

  const recordOf = (userId: string | undefined) => {
    const kept = looks.record();
    return userId !== undefined && kept?.userId === userId ? kept : undefined;
  };

  /** The rows kept here with their tags; none where the file is not whole. */
  const rowsOf = (userId: string | undefined): IKeptRows | undefined => {
    const rows = recordOf(userId)?.rows;
    return isKeptRows(rows) ? rows : undefined;
  };

  const isOlderThan = (userId: string, maxAgeMs: number): boolean =>
    isListingOld(
      recordOf(userId)?.asked,
      { asMember: plusMember(), by: appVersion, now: now() },
      maxAgeMs,
    );

  const isOld = (userId: string, isInStore: boolean): boolean =>
    (!isWholeOnly && askedFor !== userId) ||
    isOlderThan(
      userId,
      looksMaxAge({
        isInStore,
        isMaker: isMaker(),
        isTold: isTold(),
        isWholeOnly,
      }),
    );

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

  /** One owned pack's file, and in the log why it did not come. */
  const download = async (auth: IGalleryAuth, packId: string) => {
    const got = await downloadLookPack(auth, packId, { verify, media });
    if ('reason' in got) {
      logger?.warn(
        `Look pack ${packId} did not come to this computer: ${got.reason}`,
      );
    }
    return got;
  };

  const renewKept = (userId: string, theirs: readonly ILookListing[]) => {
    renewedFor = userId;
    renewKeptLooks(
      { looks, files, defaultLook, authFor, download },
      userId,
      theirs,
    ).catch((error: unknown) => {
      logger?.warn(`The looks kept here were not renewed: ${String(error)}`);
    });
  };

  /** The likes given and taken back since the listing was last asked for. */
  const answered = new Map<string, ILookLikes>();

  const theirsAmong = (listing: readonly ILookListing[]) =>
    listing.filter((look) => lookIsTheirs(look, plusMember(), Date.now()));

  /**
   * Asks the server what is new in the listing: what went wrong, or nothing.
   * One that cannot say is asked for all of it, if that `isNeeded` still: it
   * costs what the ages of the whole list were made for.
   */
  const ask = async (
    userId: string,
    isNeeded: () => boolean,
  ): Promise<TLookStoreFailure | undefined> => {
    const auth = await authFor(userId);
    if (!auth) {
      return 'signed-out';
    }
    // As the server is asked, not as it stands when it answers: Plus ending
    // meanwhile makes this listing the wrong one.
    const asMember = plusMember();
    answered.clear();
    const theirLikes = fetchMyLookLikes(auth);
    let list = isWholeOnly
      ? undefined
      : await askNewLooks(auth, rowsOf(userId));
    if (!list) {
      isWholeOnly = true;
      if (!isNeeded()) {
        return undefined;
      }
      list = await askAllLooks(auth);
    }
    if (!list.ok) {
      return list.reason;
    }
    const mine = await theirLikes;
    const { listed } = list;
    // Not answered which are theirs: the hearts stay lit as they were.
    const likedIds =
      mine ??
      new Set(
        (recordOf(userId)?.listing ?? [])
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
    askedAsMember = asMember;
    if (accountId() !== userId) {
      return 'signed-out';
    }
    askedFor = userId;
    // The listing is answered at once, with the files already here. It used
    // to wait for every file the account has, one after another: an account
    // with every look (Plus, an admin: 230) waited minutes on an empty Store,
    // and past the server's daily fence the files never came at all, so each
    // page said "Coming to this computer" for good (Ivan, 2026-12-16). A file
    // is now brought when it is wanted (`fetchPack`); only the ones here
    // that are not the version the server lists are renewed, after the answer.
    const theirs = theirsAmong(listing);
    const kept = recordOf(userId)?.files ?? {};
    looks.adopt({
      userId,
      listing,
      files: Object.fromEntries(
        theirs.flatMap(({ id }) => (kept[id] ? [[id, kept[id]] as const] : [])),
      ),
      asked: { at: now(), asMember, by: appVersion },
      ...(list.rows ? { rows: withLikeCounts(list.rows, answered) } : {}),
    });
    renewKept(userId, theirs);
    return undefined;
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
        await learn(userId, false);
        current = looks.record();
      }
      const look = current?.listing.find(({ id }) => id === packId);
      if (!current || !look || !lookIsTheirs(look, plusMember(), Date.now())) {
        return { ok: false, reason: 'not-theirs' };
      }
      const have = current.files[packId];
      // The version listed, and no other (`renewKeptLooks` says why).
      if (have && have.version === look.version) {
        return { ok: true };
      }
      const auth = await authFor(userId);
      if (!auth) {
        return { ok: false, reason: 'signed-out' };
      }
      const got = await download(auth, packId);
      if ('reason' in got) {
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

  /** The question on its way for this account, or a new one. */
  const asking = (userId: string, isNeeded: () => boolean = () => true) => {
    // Shared only while the same account asks: one signing in took up the
    // question of the one before, and was told it was signed out.
    if (inFlight?.userId !== userId) {
      const answer = ask(userId, isNeeded).finally(() => {
        if (inFlight?.answer === answer) {
          inFlight = undefined;
        }
      });
      inFlight = { userId, answer };
    }
    return inFlight.answer;
  };

  /**
   * Has a listing young enough for what wants it: what went wrong, or nothing.
   * One the server did not answer about stands for as long as a whole list
   * would, so FluidEQ opened with no connection shows the copy it has.
   */
  const learn = async (
    userId: string,
    isInStore: boolean,
  ): Promise<TLookStoreFailure | undefined> => {
    const isNeeded = () => isOld(userId, isInStore);
    let reason =
      inFlight?.userId === userId ? await inFlight.answer : undefined;
    // One asked before Plus began or ended is followed by another.
    if (!reason && isNeeded()) {
      reason = await asking(userId, isNeeded);
    }
    if (reason) {
      const { inStore, anywhere } = WHOLE_LIST_AGES;
      return (reason === 'offline' || reason === 'server') &&
        !isOlderThan(userId, isInStore ? inStore : anywhere)
        ? undefined
        : reason;
    }
    askedAsMember = recordOf(userId)?.asked?.asMember ?? false;
    if (renewedFor !== userId) {
      // A file the last run could not renew (the server's pause, a closed
      // window) is tried again once a run, as it was when each launch asked.
      renewKept(userId, theirsAmong(recordOf(userId)?.listing ?? []));
    }
    return undefined;
  };

  const answerWith = async (
    userId: string | undefined,
    have: readonly string[],
    learnt: (userId: string) => Promise<TLookStoreFailure | undefined>,
  ): Promise<TLookStoreOutcome> => {
    if (!userId) {
      // Whoever signs in next asks, though it be the same account.
      askedFor = undefined;
      return { ok: false, reason: 'signed-out' };
    }
    const reason = await learnt(userId);
    if (reason) {
      return { ok: false, reason };
    }
    const said = await looks.storeFor(have);
    return said && accountId() === userId
      ? { ok: true, store: said }
      : { ok: false, reason: 'signed-out' };
  };

  const currentStore: ILookStoreService['current'] = (
    have = [],
    isInStore = false,
  ) => answerWith(accountId(), have, (userId) => learn(userId, isInStore));

  const refreshNow: ILookStoreService['refreshNow'] = (have = []) =>
    answerWith(accountId(), have, async (userId) => {
      // One already under way asked before whatever this is asked for (a look
      // bought since): its answer cannot hold it, so another follows it.
      if (inFlight?.userId === userId) {
        await inFlight.answer;
      }
      return asking(userId);
    });

  const refreshIfDue = async () => {
    const userId = accountId();
    if (userId) {
      await learn(userId, false);
    }
  };

  const held = () => rowsOf(accountId())?.rev;

  const askForMark = async (mark: number): Promise<boolean> => {
    const userId = accountId();
    if (!userId) {
      return false;
    }
    if (inFlight?.userId === userId) {
      // Asked perhaps before the change: it is had only if its answer says so.
      await inFlight.answer;
      if (held() === mark) {
        return true;
      }
    }
    return (await asking(userId)) === undefined;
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
      const reason = lookBuyFailureOf(await refusalWord(response));
      if (OUT_OF_DATE.includes(reason)) {
        await refreshNow();
      }
      return { ok: false, reason };
    }
    const answer: unknown = await response.json();
    onSpent?.();
    // Theirs from here on, whether or not the listing can be asked for now;
    // until it is, the copy here is one to ask for again.
    const kept = recordOf(userId);
    if (kept) {
      const { asked: _asked, ...rest } = kept;
      looks.adopt({
        ...rest,
        listing: kept.listing.map((look) =>
          look.id === packId ? { ...look, owned: true } : look,
        ),
      });
    }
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
    if (!answer || accountId() !== userId) {
      return undefined;
    }
    answered.set(packId, answer);
    const current = recordOf(userId);
    const rows = rowsOf(userId);
    if (current) {
      looks.adopt({
        ...current,
        ...(rows ? { rows: withLikeCounts(rows, answered) } : {}),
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
    // Asked for what it changed: the copy here says whether Plus was on.
    currentStore().catch(() => undefined);
  });

  return {
    known: looks.known,
    pack: looks.pack,
    auth: async () => {
      const userId = accountId();
      return userId ? authFor(userId) : undefined;
    },
    current: currentStore,
    refreshNow,
    refreshIfDue,
    held,
    ask: askForMark,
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
