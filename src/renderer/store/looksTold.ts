/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which looks the corner has already told of, and whether it told of any this
 * run: shared by the two things it may say of a look, that it is new in the
 * Store (`NewLookNotice`) and that it joined Plus (`PlusNewsNotice`), so
 * neither repeats the other.
 */

/** In this window's own storage: losing it only tells them again. */
const TOLD_KEY = 'fluideq.store.looksTold';

export const readTold = (): string[] => {
  try {
    const stored: unknown = JSON.parse(
      window.localStorage.getItem(TOLD_KEY) ?? '[]',
    );
    return Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
};

export const writeTold = (told: string[]) => {
  try {
    window.localStorage.setItem(TOLD_KEY, JSON.stringify(told));
  } catch {
    // Storage refused: it is told again next run, which is all that is lost.
  }
};

/**
 * One a run: the next new look waits for the next start. The window's
 * session storage lives exactly as long as the window, so a reload keeps it
 * and a new start begins empty.
 */
const RUN_KEY = 'fluideq.store.lookToldThisRun';

export const toldThisRun = (): boolean => {
  try {
    return window.sessionStorage.getItem(RUN_KEY) === '1';
  } catch {
    return false;
  }
};

export const markToldThisRun = () => {
  try {
    window.sessionStorage.setItem(RUN_KEY, '1');
  } catch {
    // Storage refused: the next new look may speak this run too.
  }
};
