/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { LOOK_PACK_ID, parseLookNames } from './lookPack';

/**
 * THE THEME SHOW (Ivan, 2026-12-22: "make a basket or show my themes ... a
 * play all in the main header so user can set to change auto in n sec or min
 * or days like slider show"): the window themes somebody chose, how often the
 * window goes from one to the next, and in what order. Only the rules are
 * here: what a stored show may say, how long a wait is and which theme comes
 * next. What waits and what puts a theme on is the renderer's
 * (`themeShow/showPlayer.ts`).
 *
 * The words and the shuffle are FluidWallpapers' collections': every N
 * seconds, minutes, hours or days, and shuffled "every one once, in a new
 * order each round".
 */

export const SHOW_UNITS = ['seconds', 'minutes', 'hours', 'days'] as const;
export type TShowUnit = (typeof SHOW_UNITS)[number];

const UNIT_MS: Record<TShowUnit, number> = {
  seconds: 1000,
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
};

/** The least and the most a wait may be, in each unit. */
export const SHOW_EVERY_LIMITS: Record<TShowUnit, readonly [number, number]> = {
  // Ten seconds, the scenes' own shortest (`GRAPH_AUTO_CYCLE_INTERVALS`).
  seconds: [10, 999],
  minutes: [1, 999],
  hours: [1, 999],
  days: [1, 365],
};

/**
 * The window with no theme, as an item of the show. Not a pack's id, which
 * begins with a letter (`LOOK_PACK_ID`).
 */
export const NO_THEME = '-';

/** A theme in the show; its names are kept to call it by while signed out. */
export interface IShowItem {
  id: string;
  names: Record<string, string>;
}

/** What the show is made of: kept when the settings are reset. */
export interface IShowList {
  items: readonly IShowItem[];
}

/** How it plays: settings, back to these on a reset. */
export interface IShowPlay {
  playing: boolean;
  every: number;
  unit: TShowUnit;
  shuffle: boolean;
  /** Seconds, minutes and hours: what is left of the wait, held while the window is out of sight. */
  leftMs?: number;
  /** Days: the moment the wait ends by the calendar. */
  dueAt?: number;
  /** Shuffled: what is left of this round, the next one first. */
  round: readonly string[];
}

export const EMPTY_SHOW: IShowList = { items: [] };
export const NEW_SHOW_PLAY: IShowPlay = {
  playing: false,
  every: 30,
  unit: 'seconds',
  shuffle: false,
  round: [],
};

/** More themes than anybody would order by hand, and a bound for a damaged file. */
export const MAX_SHOW_ITEMS = 200;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isShowId = (value: unknown): value is string =>
  typeof value === 'string' && (value === NO_THEME || LOOK_PACK_ID.test(value));

const parsed = (text: string | null): unknown => {
  if (text === null) {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    // Not a show: one never chosen.
    return undefined;
  }
};

/** A stored list, each theme once and only what can be one. */
export const readShowList = (text: string | null): IShowList => {
  const value = parsed(text);
  if (!isRecord(value) || !Array.isArray(value.items)) {
    return EMPTY_SHOW;
  }
  const seen = new Set<string>();
  const items = value.items.flatMap((raw: unknown): IShowItem[] => {
    if (!isRecord(raw) || !isShowId(raw.id) || seen.has(raw.id)) {
      return [];
    }
    seen.add(raw.id);
    return [{ id: raw.id, names: parseLookNames(raw.names) ?? {} }];
  });
  return { items: items.slice(0, MAX_SHOW_ITEMS) };
};

/** A number of `unit` held inside what that unit allows. */
export const everyWithin = (every: number, unit: TShowUnit): number => {
  const [least, most] = SHOW_EVERY_LIMITS[unit];
  return Number.isFinite(every)
    ? Math.min(most, Math.max(least, Math.round(every)))
    : least;
};

const timeOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? value
    : undefined;

/** How a stored show plays; anything unreadable is a new show's. */
export const readShowPlay = (text: string | null): IShowPlay => {
  const value = parsed(text);
  if (!isRecord(value)) {
    return NEW_SHOW_PLAY;
  }
  const unit =
    SHOW_UNITS.find((name) => name === value.unit) ?? NEW_SHOW_PLAY.unit;
  const leftMs = timeOf(value.leftMs);
  const dueAt = timeOf(value.dueAt);
  return {
    playing: value.playing === true,
    every: everyWithin(
      typeof value.every === 'number' ? value.every : NEW_SHOW_PLAY.every,
      unit,
    ),
    unit,
    shuffle: value.shuffle === true,
    ...(leftMs === undefined ? {} : { leftMs }),
    ...(dueAt === undefined ? {} : { dueAt }),
    round: Array.isArray(value.round) ? value.round.filter(isShowId) : [],
  };
};

/** The whole wait between two themes. */
export const showWaitMs = ({
  every,
  unit,
}: Pick<IShowPlay, 'every' | 'unit'>): number =>
  everyWithin(every, unit) * UNIT_MS[unit];

/**
 * Days go by the calendar: they pass while the window is hidden, the PC
 * sleeps or FluidEQ is closed, and the show changes once when it is seen
 * again. Anything shorter is time on screen, or a window brought back every
 * few minutes would change its theme each time.
 */
export const goesByCalendar = (unit: TShowUnit): boolean => unit === 'days';

/**
 * What is left of the wait at `now`, never more than the whole of it: a clock
 * set back, or a shorter wait chosen since, does not leave the show standing.
 */
export const showLeftMs = (play: IShowPlay, now: number): number => {
  const whole = showWaitMs(play);
  const left = goesByCalendar(play.unit)
    ? (play.dueAt ?? now + (play.leftMs ?? whole)) - now
    : (play.leftMs ?? whole);
  return Math.min(whole, Math.max(0, left));
};

/** `ids` in a new order, the one worn now never first: a round ends in a change. */
export const shuffled = (
  ids: readonly string[],
  current: string | undefined,
  random: () => number,
): string[] => {
  const order = [...ids];
  for (let last = order.length - 1; last > 0; last -= 1) {
    const other = Math.floor(random() * (last + 1));
    [order[last], order[other]] = [order[other], order[last]];
  }
  if (order.length > 1 && order[0] === current) {
    order.push(...order.splice(0, 1));
  }
  return order;
};

/**
 * What is left of a shuffled round, over what may play now: a theme no longer
 * in the show leaves it, the one worn has had its turn, and an empty round is
 * dealt again.
 */
export const roundOver = (
  round: readonly string[],
  playable: readonly string[],
  current: string | undefined,
  random: () => number,
): string[] => {
  const left = round.filter((id) => id !== current && playable.includes(id));
  return left.length > 0 ? left : shuffled(playable, current, random);
};

/** The theme before or after `current` in the list, going round; none with nothing to change to. */
export const besideInShow = (
  playable: readonly string[],
  current: string | undefined,
  direction: 1 | -1,
): string | undefined => {
  const others = playable.filter((id) => id !== current);
  if (others.length === 0) {
    return undefined;
  }
  const at = playable.findIndex((id) => id === current);
  if (at < 0) {
    return direction === 1 ? playable[0] : playable[playable.length - 1];
  }
  return playable[(at + direction + playable.length) % playable.length];
};

/** `items` with the one called `id` moved to where `target` stands. */
export const movedInShow = <TItem extends Pick<IShowItem, 'id'>>(
  items: readonly TItem[],
  id: string,
  target: number,
): readonly TItem[] => {
  const from = items.findIndex((item) => item.id === id);
  const to = Math.min(items.length - 1, Math.max(0, target));
  if (from < 0 || from === to) {
    return items;
  }
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};
