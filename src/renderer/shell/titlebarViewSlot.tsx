/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type ReactNode, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

/**
 * THE GRAPH'S FULL-SCREEN KEYS IN THE HEADER (Ivan, 2026-12-17: "perhaps we
 * can keep the header and stuff on top", "the exit full screen icon on the
 * top bar too"). The header's capsule holds an empty
 * place after Help (`TitlebarViewSlot`); the graph, while it has the screen,
 * puts the header's pin, the transport's and the way out of full screen there
 * (`InTitlebarView`). View and the way into full screen are the graph's own
 * bar's (`GraphGallery`).
 *
 * One place, kept here rather than looked up by id: the header and the graph
 * mount in either order, and whichever comes second finds the other.
 */
let slot: HTMLElement | null = null;
const listeners = new Set<() => void>();

const setSlot = (element: HTMLElement | null) => {
  if (slot === element) {
    return;
  }
  slot = element;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The empty place in the header's capsule, after Help. */
export const TitlebarViewSlot = () => (
  <span className="titlebar-instrument__view" ref={setSlot} />
);

/** What the graph puts in the header's place, while both are mounted. */
export const InTitlebarView = ({ children }: { children: ReactNode }) => {
  const target = useSyncExternalStore(
    subscribe,
    () => slot,
    () => null,
  );
  return target ? createPortal(children, target) : null;
};
