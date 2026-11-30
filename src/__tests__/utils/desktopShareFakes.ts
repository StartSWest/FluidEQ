/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  peerReads,
  type IDeskMonitor,
  type IStateMessage,
  type TShareMessage,
} from '../../common/desktopShare/protocol';
import type {
  IWallpaperDisplay,
  IWallpaperScreen,
} from '../../common/wallpaper';
import type {
  IPeerGone,
  IPeerInfo,
  IPeerLink,
  TLinkRole,
} from '../../main/desktopShare/peerLink';
import type { IShareChannel } from '../../main/desktopShare/desktopShare';
import type {
  ISavedClear,
  ISavedScreen,
} from '../../main/wallpaper/arrangement';
import type {
  IDeskControl,
  IDeskPlan,
  TMonitors,
} from '../../main/wallpaper/sharing';

/**
 * Fakes for FluidEQ's desktop-sharing coordinator: a link that is told what
 * the peer does, and the manager's side as plain lists. Nothing here keeps
 * time; every event is the test's call.
 */

export interface IFakeLink extends IPeerLink {
  readonly sent: TShareMessage[];
  /** Every message asked to go, sent or refused. */
  readonly asked: TShareMessage[];
  /** The peer proved itself, declaring `features`. */
  connect(features?: string[], app?: IPeerInfo['app']): void;
  /** The peer said this. */
  hear(message: TShareMessage): void;
  /** The pipe broke, or the peer said bye. */
  breakPipe(gone?: IPeerGone): void;
  /** The channel settles now. */
  settle(): void;
  setCongested(full: boolean): void;
  drain(): void;
  readonly closedWith: string[];
  readonly retries: number;
  readonly started: boolean;
}

export const fakeLink = (): IFakeLink => {
  let peer: IPeerInfo | undefined;
  let full = false;
  let settled = false;
  let started = false;
  let retries = 0;
  let lastState: string | undefined;
  const sent: TShareMessage[] = [];
  const asked: TShareMessage[] = [];
  const closedWith: string[] = [];
  const waiters: (() => void)[] = [];
  const connected = new Set<(info: IPeerInfo) => void>();
  const messages = new Set<(message: TShareMessage) => void>();
  const gone = new Set<(info: IPeerGone) => void>();
  const drains = new Set<() => void>();
  const add =
    <T>(set: Set<T>) =>
    (listener: T) => {
      set.add(listener);
      return () => {
        set.delete(listener);
      };
    };
  const role = (): TLinkRole => {
    if (closedWith.length > 0) {
      return 'closed';
    }
    return peer ? 'client' : 'none';
  };
  return {
    sent,
    asked,
    closedWith,
    get retries() {
      return retries;
    },
    get started() {
      return started;
    },
    start: () => {
      started = true;
    },
    settled: () =>
      settled
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            waiters.push(resolve);
          }),
    settle: () => {
      settled = true;
      waiters.splice(0).forEach((resolve) => resolve());
    },
    peer: () => peer,
    role,
    send: (message) => {
      asked.push(message);
      if (!peer || !peerReads(peer, message.type)) {
        return false;
      }
      if (message.type === 'state') {
        const line = JSON.stringify(message);
        if (line === lastState) {
          return false;
        }
        lastState = line;
      }
      sent.push(message);
      return true;
    },
    congested: () => full,
    setCongested: (next) => {
      full = next;
    },
    drain: () => {
      full = false;
      drains.forEach((listener) => listener());
    },
    onDrain: add(drains),
    onConnected: add(connected),
    onMessage: add(messages),
    onDisconnected: add(gone),
    connect: (features = ['show'], app = 'fluidwallpapers') => {
      peer = { app, appVersion: '0.1.0', protocol: 2, features };
      lastState = undefined;
      connected.forEach((listener) => listener(peer as IPeerInfo));
    },
    hear: (message) => messages.forEach((listener) => listener(message)),
    breakPipe: (info = {}) => {
      peer = undefined;
      lastState = undefined;
      gone.forEach((listener) => listener(info));
    },
    retry: () => {
      retries += 1;
    },
    drop: () => undefined,
    close: (reason = 'quit') => {
      closedWith.push(reason);
    },
  };
};

/** A channel that always has this link (FluidWallpapers installed). */
export const channelOf = (
  link: IFakeLink | undefined,
): IShareChannel & { triggers: number } => {
  const channel = {
    triggers: 0,
    link: () => link,
    trigger: () => {
      channel.triggers += 1;
    },
    onLink: (listener: (each: IPeerLink) => void) => {
      if (link) {
        listener(link);
      }
      return () => undefined;
    },
  };
  return channel;
};

export const display = (
  id: number,
  x: number,
  width = 2560,
  height = 1440,
): IWallpaperDisplay => ({
  id,
  label: `Monitor ${id}`,
  x,
  y: 0,
  width,
  height,
  primary: x === 0,
});

export interface IFakeDesk extends IDeskControl {
  displaysNow: IWallpaperDisplay[];
  saved: ISavedScreen[];
  cleared: ISavedClear[];
  own: IWallpaperScreen[];
  readonly lent: number;
  readonly reclaimed: number;
  readonly published: number;
  /** Every plan played, in order. */
  readonly plans: IDeskPlan[];
  /** The looks the library plays. */
  plays: Set<string>;
  readonly paused: [TMonitors, boolean][];
  readonly stopped: TMonitors[];
  /** FluidEQ's monitors changed. */
  change(): void;
  /** How every background of ours draws (`playSettings`). */
  settings: ReturnType<IDeskControl['playSettings']>;
  /** The person's tuning of each look (`tuningOf`). */
  tunings: Record<string, NonNullable<ReturnType<IDeskControl['tuningOf']>>>;
}

export const fakeDesk = (displays: IWallpaperDisplay[]): IFakeDesk => {
  let lent = 0;
  let reclaimed = 0;
  let published = 0;
  const plans: IDeskPlan[] = [];
  const paused: [TMonitors, boolean][] = [];
  const stopped: TMonitors[] = [];
  const listeners = new Set<() => void>();
  const desk: IFakeDesk = {
    displaysNow: displays,
    saved: [],
    cleared: [],
    own: [],
    get lent() {
      return lent;
    },
    get reclaimed() {
      return reclaimed;
    },
    get published() {
      return published;
    },
    plans,
    plays: new Set(['premium:aurora', 'premium:velvet', 'premium:tide']),
    paused,
    stopped,
    applyDesk: (plan) => {
      plans.push(plan);
    },
    playable: (lookId) => desk.plays.has(lookId),
    pauseHeld: (monitors, next) => {
      paused.push([monitors, next]);
    },
    stopHeld: (monitors) => {
      stopped.push(monitors);
    },
    displays: () => desk.displaysNow,
    savedScreens: () => desk.saved,
    clearedScreens: () => desk.cleared,
    ownScreens: () => desk.own,
    held: () =>
      desk.own
        .filter((screen) => screen.phase !== 'error')
        .map((screen) => screen.displayId),
    lend: () => {
      lent += 1;
      desk.own = desk.own.filter((screen) => screen.phase === 'error');
    },
    reclaim: () => {
      reclaimed += 1;
    },
    sharingChanged: () => {
      published += 1;
    },
    onChange: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    change: () => listeners.forEach((listener) => listener()),
    settings: {},
    playSettings: () => desk.settings,
    tunings: {},
    tuningOf: (lookId) => desk.tunings[lookId],
  };
  return desk;
};

/** A screen FluidEQ's own helper plays. */
export const playing = (
  displayId: number,
  lookId = 'premium:aurora',
  phase: IWallpaperScreen['phase'] = 'running',
): IWallpaperScreen => ({
  displayId,
  lookId,
  wave: { height: 1, position: 0 },
  motion: 'music',
  phase,
});

/** A choice saved for a monitor. */
export const savedOn = (
  monitor: IWallpaperDisplay,
  lookId: string,
  claimedAt: number,
): ISavedScreen => ({
  displayId: monitor.id,
  choice: { lookId, wave: { height: 1, position: 0 }, motion: 'music' },
  claimedAt,
  chosenIn: 'fluideq',
  monitor: {
    label: monitor.label,
    x: monitor.x,
    y: monitor.y,
    width: monitor.width,
    height: monitor.height,
  },
});

/** One monitor of the other app's desk. */
export const theirMonitor = (
  monitor: IWallpaperDisplay,
  lookId: string | undefined,
  status: IDeskMonitor['status'],
  claimedAt: number,
): IDeskMonitor => ({
  rect: {
    x: monitor.x,
    y: monitor.y,
    width: monitor.width,
    height: monitor.height,
  },
  status,
  claimedAt,
  chosenIn: 'fluidwallpapers',
  ...(lookId
    ? {
        scene: { lookId, name: `Their ${lookId}`, origin: 'server' as const },
        play: { input: 'calm' as const, interactive: true },
      }
    : {}),
});

export const theirState = (
  engine: IStateMessage['engine'],
  monitors: IDeskMonitor[],
): IStateMessage => ({ type: 'state', engine, monitors });
