/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  LOOK_PACK_PARTS,
  type TLookPackPart,
  LOOK_PACK_ID,
  LOOK_PACK_KINDS,
  parseLookNames,
  type ILookPack,
  type TLookPackKind,
} from './lookPack';
import { likeCountOf } from './lookLikes';
import { skinPhotos, type ISkinPhoto } from './skinPhotos';

/**
 * The Store's looks as the server lists them (premium 0156, `look_packs()`):
 * every pack on sale, and every pack this account has whether on sale or
 * not, with its Store pictures. What a pack draws is never here: its file
 * reaches the computer only once it is the account's (`lookPack.ts`).
 */

/** The window a Store picture was drawn as on: its ink, and so its colours. */
export type TPreviewSide = 'dark' | 'light';

export interface ILookPreviewRef {
  sha12: string;
  width: number;
  height: number;
  /**
   * Drawn as on a dark or a light window, for a picture of a control on a
   * see-through ground the Store lays over its own (Ivan, 2026-12-13: the
   * cards as in the theme the person has); absent on a picture for both.
   */
  side?: TPreviewSide;
  /** One filter's photo on a sheet of a DSP skin's (`skinPhotos.ts`). */
  photo?: ISkinPhoto;
}

/** A kind this app draws, or `newer`: one of the account's looks of a kind added after it. */
export type TLookListingKind = TLookPackKind | 'newer';

export interface ILookListing {
  id: string;
  kind: TLookListingKind;
  version: number;
  price: number;
  names: Record<string, string>;
  previews: ILookPreviewRef[];
  /** What it brings (`lookPackParts`), as the server names it; empty from a server before 0157. */
  parts: TLookPackPart[];
  /** Bought or given: the account's for good. Never Plus (`lookIsTheirs`). */
  owned: boolean;
  onSale: boolean;
  /**
   * The theme FluidEQ opens wearing, chosen in Fluid Admin (premium 0197):
   * one look at a time, every signed-in account's to wear while it is.
   */
  isDefault?: true;
  /** When it was first on sale (ms), if it ever was; absent from a server before 0158. */
  soldSince?: number;
  /**
   * When it joins Plus (ms, premium 0158): its first sale and the server's
   * wait, or a date the Store chose; absent for "never" and before 0158.
   * From then a Plus member has it while Plus lasts; anybody may still buy
   * it to keep (`lookInPlus`).
   */
  plusFrom?: number;
  /**
   * The day it comes out, when that is still to come or was set (premium
   * 0166). Before it, it is shown with its pictures and its day and can be
   * bought, but its file reaches nobody: bought, it is the account's from
   * that day (`lookIsOut`).
   */
  opensAt?: number;
  /**
   * How many accounts like it, and in the last 30 days (premium 0216); absent
   * from a server before it, and then no heart is drawn (`lookLikes.ts`).
   */
  likes?: number;
  recentLikes?: number;
  /** Whether this account is one of them. */
  liked?: true;
}

/** A look at one version of it, as main and the window name what each has. */
export const lookKey = ({
  id,
  version,
}: Pick<ILookPack, 'id' | 'version'>): string => `${id}@${version}`;

/** What the window is told: the listing, and the packs it has, ready to draw. */
export interface ILookStore {
  listing: ILookListing[];
  /**
   * The packs, or with `here` only those the window did not say it had: all of
   * them together are tens of megabytes, and they used to cross again whole
   * for every look that came.
   */
  packs: ILookPack[];
  /** Every look of theirs whose file is on this computer (`lookKey`). */
  here?: string[];
  /**
   * The account's looks whose signed file this app is too old to draw
   * (`readLookPack`'s `too-new`): kept, shown in Yours as needing a newer
   * FluidEQ, never worn.
   */
  newer: string[];
  /** Whether the account has Plus now, so a look in Plus is theirs (`lookIsTheirs`). */
  plusMember: boolean;
}

/** Whether a look has joined Plus by `now` (premium 0158's `plus_from <= now()`). */
export const lookInPlus = (look: ILookListing, now: number): boolean =>
  look.plusFrom !== undefined && look.plusFrom <= now;

/** Whether a look is out: it has no day, or its day has come. */
export const lookIsOut = (look: ILookListing, now: number): boolean =>
  look.opensAt === undefined || look.opensAt <= now;

/** On sale or bought, with its day still to come. */
export const lookIsComing = (look: ILookListing, now: number): boolean =>
  !lookIsOut(look, now);

/**
 * A look the account may wear now: out, and bought or given, or in the Plus
 * it has, or the default theme, everybody's. One bought before its day is not yet: its file comes on the day.
 */
export const lookIsTheirs = (
  look: ILookListing,
  plusMember: boolean,
  now: number,
): boolean =>
  lookIsOut(look, now) &&
  (look.owned ||
    look.isDefault === true ||
    (plusMember && lookInPlus(look, now)));

/** How long a look first sold is new: the Store's badge and its one notice. */
export const LOOK_NEW_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * On sale and out, out less than `LOOK_NEW_DAYS` ago (its first sale, or its
 * day when it came later), and not the account's yet. A look still to come
 * is not new: it is coming, and its day is when it is new.
 */
export const lookIsNew = (look: ILookListing, now: number): boolean => {
  const since = Math.max(look.soldSince ?? Infinity, look.opensAt ?? 0);
  return (
    look.onSale &&
    !look.owned &&
    look.soldSince !== undefined &&
    // Its day, when it has one, is the later of the two: not yet come, not new.
    since <= now &&
    now - since < LOOK_NEW_DAYS * DAY_MS
  );
};

/**
 * How near a Plus day is said as days left rather than as a date (Ivan,
 * 2026-12-15: a new window theme joins Plus 15 days after it goes on sale,
 * and those days are said plainly, so buying it now is a choice made with
 * the real date in view).
 */
export const PLUS_COUNTDOWN_DAYS = 30;

/**
 * The whole days left until a look joins Plus, counting a day begun as one
 * ("in 1 day" on its last day), or undefined when it is in Plus already, has
 * no Plus day, or the day is further than `PLUS_COUNTDOWN_DAYS` away.
 */
export const lookPlusDaysLeft = (
  look: ILookListing,
  now: number,
): number | undefined => {
  if (look.plusFrom === undefined || look.plusFrom <= now) {
    return undefined;
  }
  const days = Math.ceil((look.plusFrom - now) / DAY_MS);
  return days <= PLUS_COUNTDOWN_DAYS ? days : undefined;
};

/** A moment the server wrote as ISO text, or absent. */
const momentOf = (value: unknown): number | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }
  const at = Date.parse(value);
  return Number.isFinite(at) ? at : undefined;
};

export type TLookStoreFailure =
  'signed-out' | 'offline' | 'unavailable' | 'server';
export type TLookStoreOutcome =
  { ok: true; store: ILookStore } | { ok: false; reason: TLookStoreFailure };

/**
 * Why a look's file could not be brought to this computer: no account, not
 * the account's, the server's downloads paused for today, refused, or it did
 * not come (offline, a file that did not check out).
 */
export type TLookFetchFailure =
  'signed-out' | 'not-theirs' | 'paused' | 'refused' | 'failed';
export type TLookFetchOutcome =
  { ok: true } | { ok: false; reason: TLookFetchFailure };

export type TLookBuyFailure =
  | TLookStoreFailure
  | 'already-owned'
  | 'price-changed'
  | 'no-credits'
  | 'unknown-pack'
  | 'banned';
export type TLookBuyOutcome =
  { ok: true; balance: number } | { ok: false; reason: TLookBuyFailure };

const SHA12 = /^[0-9a-f]{12}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const previewOf = (value: unknown): ILookPreviewRef | undefined => {
  if (
    !isRecord(value) ||
    typeof value.sha12 !== 'string' ||
    !SHA12.test(value.sha12)
  ) {
    return undefined;
  }
  const { width, height } = value;
  return typeof width === 'number' &&
    typeof height === 'number' &&
    width > 0 &&
    height > 0
    ? {
        sha12: value.sha12,
        width,
        height,
        ...(value.side === 'dark' || value.side === 'light'
          ? { side: value.side }
          : {}),
      }
    : undefined;
};

/**
 * The pictures to show on a window of `side`: a look whose pictures say
 * which window they were drawn for shows that window's, and those for both;
 * one whose pictures say nothing shows them all, as every look did before.
 * Never none while a look has pictures: a side with none of its own falls
 * back to the others rather than to an empty box.
 */
export const previewsForSide = (
  previews: readonly ILookPreviewRef[],
  side: TPreviewSide,
): ILookPreviewRef[] => {
  const shown = previews.filter(
    (preview) => preview.side === undefined || preview.side === side,
  );
  return shown.length > 0 ? shown : [...previews];
};

/** What a listed look brings: the parts this app names, in their own order. */
const partsOf = (value: unknown): TLookPackPart[] => {
  const named: unknown[] = Array.isArray(value) ? value : [];
  return LOOK_PACK_PARTS.filter((part) => named.includes(part));
};

/**
 * The server's list, keeping only what is whole. A kind this app does not know
 * is left out, unless the account has it: then it is `newer`, so Yours can say
 * a newer FluidEQ draws it.
 */
export const parseLookListing = (value: unknown): ILookListing[] => {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.flatMap((item): ILookListing[] => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      !LOOK_PACK_ID.test(item.id)
    ) {
      return [];
    }
    const known = LOOK_PACK_KINDS.find((candidate) => candidate === item.kind);
    const kind: TLookListingKind | undefined =
      known ??
      ((item.owned === true || momentOf(item.plusFrom) !== undefined) &&
      typeof item.kind === 'string'
        ? 'newer'
        : undefined);
    const names = parseLookNames(item.names);
    const { version, price } = item;
    const likes = likeCountOf(item.likes);
    if (
      kind === undefined ||
      names === undefined ||
      typeof version !== 'number' ||
      typeof price !== 'number' ||
      !Number.isInteger(version) ||
      !Number.isInteger(price) ||
      version < 1 ||
      price < 1
    ) {
      return [];
    }
    const previews = Array.isArray(item.previews)
      ? item.previews
          .map(previewOf)
          .filter(
            (preview): preview is ILookPreviewRef => preview !== undefined,
          )
      : [];
    return [
      {
        id: item.id,
        kind,
        version,
        price,
        names,
        previews: kind === 'rack' ? skinPhotos(previews) : previews,
        parts: partsOf(item.parts),
        owned: item.owned === true,
        onSale: item.onSale === true,
        soldSince: momentOf(item.soldSince),
        plusFrom: momentOf(item.plusFrom),
        opensAt: momentOf(item.opensAt),
        ...(item.default === true && kind === 'theme'
          ? { isDefault: true as const }
          : {}),
        ...(likes === undefined
          ? {}
          : { likes, recentLikes: likeCountOf(item.recent) ?? 0 }),
      },
    ];
  });
};

/** The server's refusal of a buy, by its word. */
export const lookBuyFailureOf = (word: unknown): TLookBuyFailure => {
  switch (word) {
    case 'already_owned':
      return 'already-owned';
    case 'price_changed':
      return 'price-changed';
    case 'no_credits':
    case 'negative_balance':
      return 'no-credits';
    case 'unknown_pack':
      return 'unknown-pack';
    case 'banned':
      return 'banned';
    case 'signed_out':
      return 'signed-out';
    default:
      return 'server';
  }
};

/** A Store picture's address in R2's item for `scene-media`. */
export const lookPreviewItem = (pack: string, sha12: string) =>
  `${pack}/${sha12}`;
