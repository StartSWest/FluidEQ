/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * THE WINDOW SOMEBODY DRESSED IN THEIR FREE WEEK, AS A PICTURE (Ivan,
 * 2026-12-21: when the week ends "tenemos que mostrar algo ahí ... si quiere
 * continuar y suscribirse"). The app asks with that window in front of them,
 * and the looks are gone from it by then, so its picture is taken while the
 * week runs.
 *
 * It is the app's own page alone (`capturePage`), kept in one file on this
 * computer for the account that dressed it, and sent nowhere: a picture of
 * the window can show the name of a song.
 */

/** Takes the picture and keeps it, for this account's week. */
export const WEEK_WINDOW_KEEP = 'week-window-keep';
/** The kept picture, for this account; `false` when there is none. */
export const WEEK_WINDOW_READ = 'week-window-read';
/** The window as it is now, shown beside the kept one and stored nowhere. */
export const WEEK_WINDOW_NOW = 'week-window-now';
/** Keeps the window from before the week, as the page had it when it began. */
export const USUAL_WINDOW_KEEP = 'usual-window-keep';
/** That one, for this account; `false` when there is none. */
export const USUAL_WINDOW_READ = 'usual-window-read';
/** Lets the kept pictures go. */
export const WEEK_WINDOW_DROP = 'week-window-drop';

/** The widest a kept picture is: the question shows it at half of this. */
export const WEEK_WINDOW_WIDTH = 1520;

export interface IWeekWindow {
  /** A JPEG data URL. */
  picture: string;
  width: number;
  height: number;
}

/** More than a picture of the window ever weighs, as the page sends one. */
export const WEEK_WINDOW_MAX_CHARS = 6_000_000;

/** An account as the server names one. */
export const WEEK_WINDOW_ACCOUNT =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A kept file as it reads, or undefined for one that is not this account's. */
export const readWeekWindow = (
  value: unknown,
  account: string,
): IWeekWindow | undefined => {
  if (!isRecord(value) || value.account !== account) {
    return undefined;
  }
  const { picture, width, height } = value;
  return typeof picture === 'string' &&
    picture.startsWith('data:image/jpeg;base64,') &&
    typeof width === 'number' &&
    typeof height === 'number' &&
    width > 0 &&
    height > 0
    ? { picture, width, height }
    : undefined;
};
