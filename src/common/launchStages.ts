/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How far a launch had come, and when, for one line in the app's log.
 *
 * The log had the launch's first line and, seconds later, the window's first
 * errand once shown: that a 3.x opened in seven seconds where a 2.5 took two
 * could be read from it, and where the five had gone could not (2026-12-22).
 */

/** Sent with `RENDERER_READY_EVENT`: all in milliseconds since 1970. */
export interface IPageStages {
  /** The page's script had run, everything it brings with it included. */
  ran: number;
  /** Its language and the page it opens on were in: drawing began. */
  loaded: number;
  /** The first frame with an interface in it was on screen. */
  painted: number;
}

const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

export const isPageStages = (value: unknown): value is IPageStages =>
  typeof value === 'object' &&
  value !== null &&
  'ran' in value &&
  isTime(value.ran) &&
  'loaded' in value &&
  isTime(value.loaded) &&
  'painted' in value &&
  isTime(value.painted);

/** The line itself, every stage counted from when the app began. */
export const launchLine = (
  began: number,
  asked: number,
  { ran, loaded, painted }: IPageStages,
): string => {
  const at = (time: number) => `${Math.round(time - began)} ms`;
  return `Window painted ${at(painted)} after FluidEQ began: page asked for at ${at(asked)}, its script run by ${at(ran)}, drawing from ${at(loaded)}.`;
};
