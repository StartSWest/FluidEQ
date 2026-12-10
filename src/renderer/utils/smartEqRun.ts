/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { useSyncExternalStore } from 'react';

/**
 * What Smart correction last said, for whoever is showing it.
 *
 * Plain module state rather than a context: the measurement is hosted once,
 * above the tabs (`SmartEqEngine`), so that no view can end it, and a
 * context provider is a component too. This module also held the handles
 * of a single measurement on a press ("Measure once") and whether one was
 * running; that way of measuring is gone (Ivan, 2026-12-10).
 */

/**
 * An announcement — a run finishing, a correction made — and which one it is.
 *
 * Said, then gone. These modes run for hours and are silent for most of that,
 * so a remark that stayed up would be a stale sentence hanging over the
 * toolbar all evening. How long it stays is the stylesheet's: whatever shows
 * it holds it for a `smart-eq-status-hold` animation and ends it by id when
 * that ends (`endSmartEqStatus`). Long enough to read twice, and anything new
 * starts a new hold, so a measurement reporting progress keeps it up for as
 * long as it is working; the same words again are not news and start none.
 *
 * It was a six-second timer in the engine, which ran whether or not anything
 * was drawn: a remark made behind a minimised window was gone before anybody
 * looked.
 */
export interface ISmartEqStatus {
  id: number;
  text: string;
}

let status: ISmartEqStatus | undefined;
let lastStatusId = 0;
/** What is showing the status now: Auto EQ's panel, while it is open. */
const statusViews = new Set<() => void>();

const emitStatus = () => statusViews.forEach((listener) => listener());

export const setSmartEqStatus = (text: string) => {
  if (text === (status?.text ?? '')) {
    return;
  }
  // Said to nobody, a remark is over — kept, it would come up over whatever
  // the page next opened on, long after the moment it was about.
  if (!text || statusViews.size === 0) {
    status = undefined;
    emitStatus();
    return;
  }
  lastStatusId += 1;
  status = { id: lastStatusId, text };
  emitStatus();
};

/**
 * The remark named by `id` has been shown for its moment. By id, because a
 * newer one can arrive while it is showing, and the older one's end must not
 * take the newer away.
 */
export const endSmartEqStatus = (id: number) => {
  if (status?.id !== id) {
    return;
  }
  status = undefined;
  emitStatus();
};

/** Module-level, so React keeps one subscription per view for its life. */
const subscribeStatus = (listener: () => void) => {
  statusViews.add(listener);
  return () => {
    statusViews.delete(listener);
    // The last view has gone, and the animation that would have ended the
    // remark went with it; nothing will end it now, so it is over.
    if (statusViews.size === 0) {
      status = undefined;
    }
  };
};

const readStatus = () => status;

export const useSmartEqStatus = () =>
  useSyncExternalStore(subscribeStatus, readStatus, readStatus);
