/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readStored, writeStored } from '../utils/graphStorage';

/**
 * How blurred the scene is behind the amp's panes, in pixels: its own, as the
 * full app keeps one for its panels over a scene (`scenePanels.ts`; Ivan,
 * 2026-12-10: "add the blur slider too, like in the full app"). The frost it
 * always had, 24px, is where it starts and as far as it goes.
 */
export const PLAYER_BLUR_MAX = 24;

const KEY = 'fluideq.playerBlur';

const clamp = (value: number) =>
  Math.round(Math.min(PLAYER_BLUR_MAX, Math.max(0, value)));

const read = () => {
  const raw = readStored(KEY);
  const value = Number(raw);
  return raw === null || !Number.isFinite(value)
    ? PLAYER_BLUR_MAX
    : clamp(value);
};

let blur = read();
const listeners = new Set<() => void>();

export const setPlayerBlur = (next: number) => {
  const value = clamp(next);
  if (value === blur) {
    return;
  }
  blur = value;
  writeStored(KEY, String(value));
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const usePlayerBlur = () =>
  useSyncExternalStore(
    subscribe,
    () => blur,
    () => PLAYER_BLUR_MAX,
  );

/**
 * The whole filter, as the stylesheet lays it on every pane of the amp's
 * glass (`--player-frost`): the keyword `none` at 0, because a blur of 0px is
 * still a filter and still costs its compositing every frame.
 */
export const playerFrost = (value: number) =>
  value > 0 ? `blur(${value}px) saturate(1.15)` : 'none';
