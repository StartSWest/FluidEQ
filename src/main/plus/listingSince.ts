/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { refusesArguments } from './galleryApi';

/**
 * A list of the server's kept here row by row, so that it is asked only for
 * the rows that are not the ones held. Asked for whole, the Store's looks came
 * every one of them each time, nearly always the very same ones.
 *
 * Each row is kept AS IT CAME with the tag the server gave it, also one this
 * FluidEQ cannot read: the server goes by the tags, and would tell a later
 * FluidEQ, which can, that nothing is new. A tag is the server's own, never
 * looked into; `rev` is the list's, which the words on the line speak of
 * (`listingWords.ts`).
 */

/** The server's own limit for what it is told is held. */
const MAX_ROWS = 5_000;

export interface IKeptRow {
  tag: string;
  row: Record<string, unknown>;
}

/** Likes in all and in the last 30 days, by look; one not named has none. */
export interface IKeptLikes {
  tag: string;
  of: Record<string, [number, number]>;
}

export interface IKeptRows {
  rev: number;
  rows: Record<string, IKeptRow>;
  likes?: IKeptLikes;
}

export interface INewRows {
  rev: number;
  rows: { id: string; tag: string; row: Record<string, unknown> }[];
  gone: string[];
  likes?: IKeptLikes;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isRev = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value);

const isCount = (value: unknown): value is number => isRev(value) && value >= 0;

const isLikes = (value: unknown): value is IKeptLikes =>
  isRecord(value) &&
  typeof value.tag === 'string' &&
  isRecord(value.of) &&
  Object.values(value.of).every(
    (pair) => Array.isArray(pair) && pair.length === 2 && pair.every(isCount),
  );

/** Whether what was read from disk is whole; one that is not is asked for anew. */
export const isKeptRows = (value: unknown): value is IKeptRows =>
  isRecord(value) &&
  isRev(value.rev) &&
  isRecord(value.rows) &&
  Object.values(value.rows).every(
    (kept) =>
      isRecord(kept) && typeof kept.tag === 'string' && isRecord(kept.row),
  ) &&
  (value.likes === undefined || isLikes(value.likes));

/**
 * The server's answer, or undefined when it is not one. All or nothing: a row
 * left out here would never be sent again, its list's `rev` being held.
 */
export const readNewRows = (value: unknown): INewRows | undefined => {
  if (
    !isRecord(value) ||
    !isRev(value.rev) ||
    !Array.isArray(value.rows) ||
    !Array.isArray(value.gone) ||
    !value.gone.every((id): id is string => typeof id === 'string') ||
    (value.likes !== undefined && !isLikes(value.likes))
  ) {
    return undefined;
  }
  const rows = value.rows.flatMap((item: unknown) => {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.tag !== 'string'
    ) {
      return [];
    }
    const { tag, ...row } = item;
    return [{ id: item.id, tag: item.tag, row }];
  });
  return rows.length === value.rows.length
    ? {
        rev: value.rev,
        rows,
        gone: value.gone,
        ...(value.likes === undefined ? {} : { likes: value.likes }),
      }
    : undefined;
};

/** What the server is told is held; nothing, for the whole list, past its limit. */
export const tagsOf = (kept: IKeptRows | undefined): Record<string, string> => {
  const rows = Object.entries(kept?.rows ?? {});
  return rows.length > MAX_ROWS
    ? {}
    : Object.fromEntries(rows.map(([id, { tag }]) => [id, tag]));
};

/** What is held, with what is new. */
export const withNewRows = (
  kept: IKeptRows | undefined,
  { rev, rows, gone, likes = kept?.likes }: INewRows,
): IKeptRows => {
  const next = new Map(Object.entries(kept?.rows ?? {}));
  gone.forEach((id) => next.delete(id));
  rows.forEach(({ id, tag, row }) => next.set(id, { tag, row }));
  return {
    rev,
    rows: Object.fromEntries(next),
    ...(likes === undefined ? {} : { likes }),
  };
};

const placeOf = ({ place }: Record<string, unknown>) =>
  typeof place === 'number' ? place : Number.MAX_SAFE_INTEGER;

/** The rows in the server's order, by `place` where they have one and then by id. */
export const rowsInOrder = ({ rows }: IKeptRows): Record<string, unknown>[] =>
  Object.entries(rows)
    .sort(
      ([a, { row: one }], [b, { row: other }]) =>
        placeOf(one) - placeOf(other) || (a < b ? -1 : 1),
    )
    .map(([, { row }]) => row);

/** The Store's rows as `look_packs` gives them: in order, with their likes. */
export const lookRowsOf = (kept: IKeptRows): Record<string, unknown>[] => {
  const counts = kept.likes && new Map(Object.entries(kept.likes.of));
  return rowsInOrder(kept).map((row) => {
    if (!counts || typeof row.id !== 'string') {
      return row;
    }
    const [likes, recent] = counts.get(row.id) ?? [0, 0];
    return { ...row, likes, recent };
  });
};

/**
 * With what the server answered to the likes given here since: its next answer
 * leaves the likes out when they are as they were, and these would go back.
 */
export const withLikeCounts = (
  kept: IKeptRows,
  counts: ReadonlyMap<string, { likes: number; recent: number }>,
): IKeptRows =>
  kept.likes && counts.size > 0
    ? {
        ...kept,
        likes: {
          ...kept.likes,
          of: Object.fromEntries([
            ...Object.entries(kept.likes.of),
            ...[...counts].map(
              ([id, { likes, recent }]): [string, [number, number]] => [
                id,
                [likes, recent],
              ],
            ),
          ]),
        },
      }
    : kept;

export type TSinceOutcome =
  | { ok: true; kept: IKeptRows }
  /** `unknown`: a server from before the question, asked the old way instead. */
  | { ok: false; reason: 'unknown' | 'signed-out' | 'offline' | 'server' };

/**
 * Asks what is new since what is held, and answers with the list as it is
 * now. A server that will not take what it is told is held is asked for the
 * whole list, once.
 */
export const askSince = async (
  post: (body: Record<string, unknown>) => Promise<Response>,
  kept: IKeptRows | undefined,
  extra: (kept: IKeptRows | undefined) => Record<string, unknown> = () => ({}),
): Promise<TSinceOutcome> => {
  const askWith = async (held: IKeptRows | undefined) => {
    const have = tagsOf(held);
    // What is not said to be held is sent again, so it is not kept either: a
    // look taken off sale would stay for good.
    const base = Object.keys(have).length > 0 ? held : undefined;
    const response = await post({ p_have: have, ...extra(base) });
    return { base, response };
  };
  try {
    let { base, response } = await askWith(kept);
    if (response.status === 400 && base) {
      ({ base, response } = await askWith(undefined));
    }
    if (!response.ok) {
      if (await refusesArguments(response)) {
        return { ok: false, reason: 'unknown' };
      }
      return {
        ok: false,
        reason:
          response.status === 401 || response.status === 403
            ? 'signed-out'
            : 'server',
      };
    }
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return { ok: false, reason: 'server' };
    }
    const news = readNewRows(body);
    return news
      ? { ok: true, kept: withNewRows(base, news) }
      : { ok: false, reason: 'server' };
  } catch {
    return { ok: false, reason: 'offline' };
  }
};
