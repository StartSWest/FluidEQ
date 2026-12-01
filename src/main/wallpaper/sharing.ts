import {
  DEFAULT_WALLPAPER_WAVE,
  type IWallpaperChoice,
  type IWallpaperDisplay,
  type IWallpaperPeerScene,
  type IWallpaperScreen,
  type IWallpaperTuning,
  type TWallpaperPhase,
} from '../../common/wallpaper';
import type { IPlay } from '../../common/desktopShare/protocol';
import type { TSendOutcome } from '../desktopShare/sends';
import type { ISavedClear, ISavedDate, ISavedScreen } from './arrangement';

/**
 * The desktop backgrounds as desktop sharing sees them (FluidWallpapers'
 * one-engine design, §5): when FluidWallpapers is installed too, one app's
 * engine plays every monitor at a time, and the other shows the same desk as
 * its own. The manager knows nothing of the other app; it asks these.
 */

/** What the other app plays on one monitor, as FluidEQ shows it. */
export interface IPeerScreen {
  lookId: string;
  phase: Exclude<TWallpaperPhase, 'error'>;
  /** Its name, as the other app said it: shown where ours is unknown. */
  scene: IWallpaperPeerScene;
  motion: IWallpaperChoice['motion'];
  /** 0 night .. 100 day, or absent: the scene's own hour. */
  daylight?: number;
  interactive: boolean;
  /** FluidEQ's pause and stop reach it: the other app takes commands. */
  reached: boolean;
}

/**
 * What FluidEQ does on one monitor as it plays the desk (a take granted,
 * carry-on, adoption): play what it saved there; play the other app's choice,
 * kept as ours with its date; stop it, by the person's choice at `date`; or
 * leave it as it is.
 */
export type TDeskStep =
  | { kind: 'ours' }
  | { kind: 'choice'; choice: IWallpaperChoice; date: ISavedDate }
  | { kind: 'stop'; date: ISavedDate }
  | { kind: 'keep' };

/** One step per monitor, by display id. */
export type IDeskPlan = Map<number, TDeskStep>;

/** What a pause, resume or stop names: some monitors, or every one. */
export type TMonitors = readonly number[] | 'all';

/** The manager's side, handed to desktop sharing once it exists. */
export interface IDeskControl {
  /** The connected monitors, in physical pixels. */
  displays(): IWallpaperDisplay[];
  /** What each monitor was set to show, dated. */
  savedScreens(): readonly ISavedScreen[];
  /** The monitors the person stopped, dated. */
  clearedScreens(): readonly ISavedClear[];
  /** What FluidEQ's own helpers do, monitor by monitor (failures included). */
  ownScreens(): IWallpaperScreen[];
  /** The monitors one of FluidEQ's own helpers plays. */
  held(): number[];
  /** Every helper of FluidEQ's stops, at once; what was saved stays. */
  lend(): void;
  /**
   * What was saved comes back on every monitor FluidEQ plays nothing on
   * (the other app went, or turned out to play nothing).
   */
  reclaim(): void;
  /**
   * Plays the desk as planned, monitor by monitor; a monitor the plan does
   * not name is left alone. While the other app plays, what is planned is
   * only kept.
   */
  applyDesk(plan: IDeskPlan): void;
  /** FluidEQ's library plays this look here now, under this account. */
  playable(lookId: string): boolean;
  /**
   * The other app asked (`command`): pause, resume or stop what FluidEQ's
   * own helpers play there. Monitors FluidEQ does not play are left alone.
   */
  pauseHeld(monitors: TMonitors, paused: boolean): void;
  stopHeld(monitors: TMonitors): void;
  /** What the window is told changed: the other app's desk, say. */
  sharingChanged(): void;
  /** FluidEQ's own monitors changed. Returns how to stop listening. */
  onChange(listener: () => void): () => void;
  /**
   * How every background of FluidEQ's draws: the Set dialog's rate and the
   * window's quality. They travel with each scene to the other app (engine
   * priority, `IPlay`).
   */
  playSettings(): Pick<IPlay, 'frameRate' | 'quality'>;
  /**
   * The person's tuning of a look, as the window has it: it travels with
   * that look's scene to the other app too (engine priority).
   */
  tuningOf(lookId: string): IWallpaperTuning | undefined;
}

/** One monitor's scene, set by the person, for the other app to play. */
export interface IWallpaperSend {
  display: IWallpaperDisplay;
  choice: IWallpaperChoice;
  /** The person's choice, dated (`personNow`). */
  claimedAt: number;
}

/** Desktop sharing, as the manager asks it. */
export interface IWallpaperSharing {
  /** Given the manager's side, once, as the manager is made. */
  attach(desk: IDeskControl): void;
  /** The other app has the desktop, or is about to: nothing of ours starts. */
  holds(): boolean;
  /** What the other app plays on this monitor, if it plays it. */
  shownOn(
    display: IWallpaperDisplay,
    all: readonly IWallpaperDisplay[],
  ): IPeerScreen | undefined;
  /** The newest `claimedAt` the other app has said. */
  highestSeen(): number;
  /** About to place a background: FluidWallpapers installed since is found. */
  beforePlace(): void;
  /**
   * Whether the launch restore may bring backgrounds back, once the channel
   * has settled and, with no other app heard, the one check for its helper
   * has answered (§5.5 step 4). Never on a clock.
   */
  launch(): Promise<boolean>;
  /** The launch restore has run, or was held back. */
  restored(): void;
  /** FluidEQ is quitting, every helper of its stopped: tell the other app. */
  bye(): void;
  /**
   * A set of the person's is a take now (§5.4): the other app plays the
   * desktop and hands it over when asked.
   */
  mustTake(): boolean;
  /**
   * Takes the desktop: one take at a time, a second set waiting on the
   * first's answer. Granted, desktop sharing plays the desk (`applyDesk`),
   * the new choice among it.
   */
  take(): Promise<'granted' | 'denied' | 'gone'>;
  /** The person's pause, resume or stop of monitors the other app plays. */
  command(
    kind: 'pause' | 'resume' | 'stop',
    displays: readonly IWallpaperDisplay[] | 'all',
  ): void;
  /** FluidEQ's library or its account changed: what it can play may have. */
  libraryChanged(): void;
  /**
   * FluidWallpapers runs and its engine plays everything (engine priority,
   * `send`): a set of the person's is sent to it, and nothing of
   * FluidEQ's own starts.
   */
  mustSend(): boolean;
  /** Sends one monitor's scene to the other app; answered once it has. */
  send(request: IWallpaperSend): Promise<TSendOutcome>;
}

/** One monitor the other app plays, as a screen of ours. */
export const peerScreenOf = (
  display: IWallpaperDisplay,
  peer: IPeerScreen,
  kept: IWallpaperChoice | undefined,
): IWallpaperScreen => ({
  displayId: display.id,
  lookId: peer.lookId,
  wave: kept?.wave ?? DEFAULT_WALLPAPER_WAVE,
  motion: peer.motion,
  ...(peer.daylight === undefined
    ? {}
    : { daylight: { source: 'own', daylight: peer.daylight } }),
  ...(peer.interactive ? {} : { interactive: false }),
  phase: peer.phase,
  peer: { ...peer.scene, ...(peer.reached ? { reached: true } : {}) },
});

/**
 * Every monitor as the window shows it: the other app's scene wherever it
 * plays and no helper of ours does, FluidEQ's own everywhere else.
 */
export const screensWithPeer = (
  own: readonly IWallpaperScreen[],
  displays: readonly IWallpaperDisplay[],
  shownOn: (display: IWallpaperDisplay) => IPeerScreen | undefined,
  kept: (displayId: number) => IWallpaperChoice | undefined,
): IWallpaperScreen[] => {
  const theirs = displays.flatMap((display) => {
    const playing = own.some(
      (screen) => screen.displayId === display.id && screen.phase !== 'error',
    );
    const peer = playing ? undefined : shownOn(display);
    return peer ? [peerScreenOf(display, peer, kept(display.id))] : [];
  });
  const taken = new Set(theirs.map((screen) => screen.displayId));
  return [...own.filter((screen) => !taken.has(screen.displayId)), ...theirs];
};
