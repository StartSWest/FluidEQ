/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * "Show the graph", from anywhere — the announcement of new scenes plays its
 * first one there, and the Store's shelf of what is yours any scene. The same
 * shape as `requestPlusTab`: a module-level request with one listener in
 * practice (`App.tsx`), which runs what the gallery's "show on the graph"
 * already runs: the graph's card under the page, or the EQ page.
 */

const listeners = new Set<() => void>();

export const subscribeGraphShowRequests = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const requestGraphShow = () => {
  listeners.forEach((listener) => listener());
};
