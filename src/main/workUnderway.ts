/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Work this process has under way that a restart would throw away: an
 * assistant writing a reply, a song being separated, a model on its way down.
 *
 * Asked before an update installs itself (`unattendedUpdate.ts`), and says
 * when the last of it is over, which is when a waiting update may.
 */
let underway = 0;
const checks = new Set<() => boolean>();
const listeners = new Set<() => void>();

export const isWorkUnderway = (): boolean =>
  underway > 0 || [...checks].some((isWorking) => isWorking());

/**
 * Something that may have been the last of it is over. Looked at once what
 * is running now has finished: one reply ends and the message queued behind
 * it begins the next in the same breath, and an update let in between the
 * two would have cut the second off.
 */
export const noteWorkOver = (): void => {
  setImmediate(() => {
    if (!isWorkUnderway()) {
      listeners.forEach((listener) => listener());
    }
  });
};

/** One piece of work begins; the answer ends it, once however often called. */
export const beginWork = (): (() => void) => {
  underway += 1;
  let isOver = false;
  return () => {
    if (!isOver) {
      isOver = true;
      underway -= 1;
      noteWorkOver();
    }
  };
};

/** Work somebody else knows the state of; the answer forgets the question. */
export const watchWork = (isWorking: () => boolean): (() => void) => {
  checks.add(isWorking);
  return () => {
    checks.delete(isWorking);
  };
};

/** Told each time nothing is under way any more. */
export const onWorkOver = (listener: () => void): void => {
  listeners.add(listener);
};
