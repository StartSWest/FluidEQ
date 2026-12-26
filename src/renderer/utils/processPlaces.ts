/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAppProcess } from '../../main/ipc/processes';

/**
 * Where each process stands in the Processes list while the list is open.
 *
 * FluidEQ starts and ends small programs all the time: the volume follower
 * lives as long as a slider is on screen, the capture as long as something
 * listens, a card on the desktop for seconds. Drawn straight from each answer,
 * every one of those took a row out of the middle of the table or put one in,
 * and all the rows under it jumped by its height. So a row, once shown, keeps
 * its place until the list closes: the place of a process that ended says so,
 * and is taken again by the next process that does the same job.
 */
export interface IProcessPlace {
  /** The place's own number, so the row drawn in it stays the same element. */
  key: number;
  /** The process in it, or the last one that was. */
  row: IAppProcess;
  hasEnded: boolean;
}

/** Chromium's own helpers share a role and are told apart by their service. */
const doTheSame = (a: IAppProcess, b: IAppProcess) =>
  a.role === b.role && a.detail === b.detail;

/**
 * The places after one more answer. The first answer's are in main's own
 * order; whatever starts later and finds no place left by its like goes under
 * the last one, where it moves nothing.
 */
export const keepPlaces = (
  places: readonly IProcessPlace[],
  rows: readonly IAppProcess[],
): IProcessPlace[] => {
  const waiting = new Map(rows.map((row) => [row.pid, row]));
  const next = places.map((place): IProcessPlace => {
    const row = waiting.get(place.row.pid);
    // A process id is reused by Windows, for a process of any kind.
    if (!row || !doTheSame(row, place.row)) {
      return { ...place, hasEnded: true };
    }
    waiting.delete(row.pid);
    return { ...place, row, hasEnded: false };
  });
  waiting.forEach((row) => {
    const free = next.findIndex(
      (place) => place.hasEnded && doTheSame(place.row, row),
    );
    if (free >= 0) {
      next[free] = { ...next[free], row, hasEnded: false };
    } else {
      next.push({ key: next.length, row, hasEnded: false });
    }
  });
  return next;
};
