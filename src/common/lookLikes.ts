/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookListing } from './lookStore';

/**
 * LIKES ON THE STORE'S LOOKS (Ivan, 2026-12-25: "añadir me gusta a los
 * themas ... a themas o piezas"; premium 0216): one for an account and a
 * look, a theme's apart from its pieces'. The server keeps the sums; nobody
 * is told who gave one.
 */

/** What the server says of one look's likes. */
export interface ILookLikes {
  likes: number;
  /** Those of the last 30 days, today's included. */
  recent: number;
  /** Whether this account's is among them. */
  liked: boolean;
}

/** A listed look's likes as they stood when its page was opened. */
export type TLookStanding = Pick<ILookLikes, 'likes' | 'recent'>;
export type TLookStandings = ReadonlyMap<string, TLookStanding>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A count the server sent, or undefined for anything that is not one. */
export const likeCountOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    ? value
    : undefined;

/** `like_look`'s and `unlike_look`'s answer. */
export const parseLookLikes = (value: unknown): ILookLikes | undefined => {
  if (!isRecord(value) || typeof value.liked !== 'boolean') {
    return undefined;
  }
  const likes = likeCountOf(value.likes);
  const recent = likeCountOf(value.recent);
  return likes === undefined || recent === undefined
    ? undefined
    : { likes, recent, liked: value.liked };
};

/** The look with these likes on it, in the listing's own fields. */
export const withLikes = (
  { liked: _was, ...look }: ILookListing,
  { likes, recent, liked }: ILookLikes,
): ILookListing => ({
  ...look,
  likes,
  recentLikes: recent,
  ...(liked ? { liked: true as const } : {}),
});

/** The look as it is sold, without what changes with every heart pressed. */
export const withoutLikes = ({
  likes: _likes,
  recentLikes: _recentLikes,
  liked: _liked,
  ...look
}: ILookListing): ILookListing => look;

/**
 * The most liked first: by the likes of the last 30 days, so what was liked
 * long ago does not hold the front for good, then by all of them. Looks that
 * tie, as all do before the first like, keep the order given, the Store's
 * own: newest first.
 */
export const mostLikedFirst = (
  looks: readonly ILookListing[],
  standings: TLookStandings,
): ILookListing[] => {
  const of = ({ id }: ILookListing) =>
    standings.get(id) ?? { likes: 0, recent: 0 };
  return [...looks].sort(
    (a, b) => of(b).recent - of(a).recent || of(b).likes - of(a).likes,
  );
};

/** Whether anybody liked any of these looks in the last 30 days, which is what Featured goes by. */
export const anyLiked = (
  looks: readonly ILookListing[],
  standings: TLookStandings,
): boolean => looks.some(({ id }) => (standings.get(id)?.recent ?? 0) > 0);
