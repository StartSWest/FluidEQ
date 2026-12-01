/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  matchRect,
  MAX_MONITORS,
  type ICommandMessage,
  type IRect,
  type IStateMessage,
} from '../../common/desktopShare/protocol';
import type { IWallpaperDisplay } from '../../common/wallpaper';
import type {
  IDeskControl,
  IPeerScreen,
  TMonitors,
} from '../wallpaper/sharing';
import { rectOf, screensOf } from './ourDesk';

/**
 * Between FluidEQ's monitors and the other app's desk, by rectangle: what it
 * plays on one of ours, which of ours its command names, and our command for
 * the monitors it plays (FluidWallpapers' one-engine design, §5.3.1, §5.7).
 * Pure. FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

const PHASE: Record<string, IPeerScreen['phase'] | undefined> = {
  starting: 'starting',
  live: 'running',
  paused: 'paused',
};

/** What the other app plays on this monitor of ours, if it plays it. */
export const peerScreenOn = (
  theirs: IStateMessage,
  display: IWallpaperDisplay,
  all: readonly IWallpaperDisplay[],
  reached: boolean,
): IPeerScreen | undefined => {
  const screens = screensOf(all).map((each) => ({
    id: each.id,
    rect: rectOf(each),
  }));
  const monitor = theirs.monitors.find(
    (each) =>
      each.scene !== undefined &&
      PHASE[each.status] !== undefined &&
      matchRect(each.rect, screens)?.id === display.id,
  );
  const phase = monitor ? PHASE[monitor.status] : undefined;
  if (!monitor?.scene || !phase) {
    return undefined;
  }
  const { scene, play } = monitor;
  return {
    lookId: scene.lookId,
    phase,
    scene: {
      name: scene.name,
      ...(scene.author ? { author: scene.author } : {}),
    },
    motion: play?.input === 'calm' ? 'calm' : 'music',
    ...(play?.daylight === undefined ? {} : { daylight: play.daylight }),
    interactive: play?.interactive ?? true,
    reached,
  };
};

/**
 * The monitors a command of the other app's means among those our helpers
 * play: every one with no rectangles, else the ones its rectangles match.
 * Undefined when it names none of ours (it is then ignored).
 */
export const heldTargets = (
  desk: Pick<IDeskControl, 'displays' | 'held'>,
  rects: readonly IRect[] | undefined,
): TMonitors | undefined => {
  const held = new Set(desk.held());
  if (held.size === 0) {
    return undefined;
  }
  if (!rects) {
    return 'all';
  }
  const ours = desk
    .displays()
    .filter((display) => held.has(display.id))
    .map((display) => ({ id: display.id, rect: rectOf(display) }));
  const ids = [
    ...new Set(rects.flatMap((rect) => matchRect(rect, ours)?.id ?? [])),
  ];
  return ids.length > 0 ? ids : undefined;
};

/** Our Pause, Resume or Stop for monitors the other app plays, or every one. */
export const commandOf = (
  kind: ICommandMessage['kind'],
  displays: readonly IWallpaperDisplay[] | 'all',
): ICommandMessage | undefined => {
  if (displays === 'all') {
    return { type: 'command', kind };
  }
  const rects = screensOf(displays).slice(0, MAX_MONITORS).map(rectOf);
  return rects.length > 0 ? { type: 'command', kind, rects } : undefined;
};
