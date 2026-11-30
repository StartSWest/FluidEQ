import {
  app,
  screen,
  type BrowserWindow,
  type Display,
  type WebContents,
} from 'electron';
import log from 'electron-log';
import {
  WALLPAPER,
  screenNeedsSound,
  wallpaperPauseReason,
  type IWallpaperAudio,
  type IWallpaperChoice,
  type IWallpaperDisplay,
  type IWallpaperPause,
  type IWallpaperScreen,
  type IWallpaperStart,
  type IWallpaperState,
  type IWallpaperTuning,
  type TWallpaperDaylight,
  type TWallpaperError,
} from '../../common/wallpaper';
import {
  sameScenePerformance,
  type IScenePerformance,
} from '../../common/scenePerformance';
import {
  sameSceneCameraControl,
  type ISceneCameraControl,
} from '../../common/sceneCameraControl';
import type { IScenePack } from '../../common/scenePacks';
import { DEFAULT_LOCALE, type LocaleCode } from '../../common/i18n';
import type { IDesktopSoundClient } from '../coreProcess/coreClient';
import type { ISceneOwnership } from '../plus/sceneOwnership';
import { isSceneFailure, type TSceneFailure } from '../scenePackStore';
import type { TSceneFailureReason } from '../../common/sceneFailureLog';
import {
  EMPTY_ARRANGEMENT,
  matchSavedScreens,
  savedMonitorOf,
  type IArrangementStore,
  type ISavedScreen,
} from './arrangement';
import { createDesktopHost } from './desktopHost';
import { createNativeDesktopSurface } from './nativeSurface';
import type { IDesktopSurfaceOptions, IDesktopSurface } from './surface';
import createWallpaperAudioRelay from './audioRelay';
import { createMonitorBackgrounds } from './backgrounds';
import { watchDesktopConditions, type IDesktopConditions } from './conditions';
import { toWallpaperDisplays } from './displays';
import { wallpaperHostPath } from './nativeHost';
import { sameScenePack, type IWallpaperScenes } from './scenes';
import { createDeskActions } from './deskActions';
import createSavedDesk from './savedDesk';
import { screensWithPeer, type IWallpaperSharing } from './sharing';

export interface IWallpaperDeps extends IWallpaperScenes {
  getMainWindow(): BrowserWindow | null;
  /** Which looks this account may play (`plus/sceneOwnership.ts`). */
  ownership: Pick<ISceneOwnership, 'owns' | 'subscribe'>;
  /** Where each monitor's background is remembered between launches. */
  arrangement: IArrangementStore;
  /** A page drew this pack of the look (`sceneBuilds.ts`). */
  sceneDrawn(lookId: string, pack: IScenePack): void;
  /**
   * This pack of the look would not build. True when an earlier build of it
   * is kept, which `loadScene` answers in its place from now on.
   */
  sceneWouldNotBuild(lookId: string, pack: IScenePack): boolean;
  /**
   * A look whose code would not build, put right from a better copy
   * (`memberScenes/sceneRecovery.ts`): true once one is kept, which
   * `loadScene` then answers. Absent, nothing is recovered.
   */
  recoverScene?(lookId: string): Promise<boolean>;
  /** The window's language as main has it, for the words a page shows. */
  locale(): LocaleCode;
  /** Told whenever the window's language changes; returns how to stop. */
  onLocale(listener: (next: LocaleCode) => void): () => void;
  /**
   * Desktop sharing with FluidWallpapers (`desktopShare/`): absent, FluidEQ
   * plays every monitor it is asked to, as it always did.
   */
  sharing?: IWallpaperSharing;
  /**
   * The music the backgrounds move to, heard by the core; the window is
   * asked only when the core cannot hear it (`desktopSound.ts`).
   */
  desktopSound: IDesktopSoundClient;
  /**
   * `FluidEQ-Scenes.exe` and the ANGLE it draws with, where they are: the
   * backgrounds it can draw as their page would are drawn by it
   * (`desktopHost.ts`), with no hidden page per monitor.
   */
  sceneHost?: { executable: string; angleDir: string };
  /**
   * Whether the backgrounds need the window loaded: one follows the music
   * and only the window can hear it for them. Told at every change, so a
   * window in the tray is kept for them and let go after (`windowUnload.ts`).
   */
  holdWindow?: (isHeld: boolean) => void;
  /**
   * Whether any monitor has a background set, playing or waiting for its
   * cable, told at every change: what draws them is main's child, so main
   * stays while one is set (`appLeave.ts`).
   */
  onBusy?: (busy: boolean) => void;
}

/** Failures a monitor changing shape may clear. */
const RETRIED_ON_DISPLAY_CHANGE: readonly TWallpaperError[] = [
  'missing-display',
  'host',
  'renderer',
];

/**
 * Failures of a monitor's scene itself, which another scene answers: a
 * monitor following the graph whose visualizer was removed, or would not run
 * here, takes the graph's next one. Anything else — a monitor unplugged, the
 * membership gone, the desktop itself — waits as it always did.
 */
const MENDED_BY_ANOTHER_SCENE: readonly TWallpaperError[] = [
  'missing-scene',
  'refused',
];

/**
 * Every monitor's background — what it shows, what it was last set to show,
 * kept between launches — and everything that starts, pauses or stops them:
 * the window's requests, the membership, the scenes, the monitors themselves
 * and the power state.
 */
export const createWallpaperManager = (deps: IWallpaperDeps) => {
  const remembered = deps.arrangement.read();
  let { pauseOnBattery, performance, cameraControl, tuning } = remembered;
  const { sharing } = deps;
  const desk = createSavedDesk({
    remembered,
    highestSeen: () => sharing?.highestSeen() ?? 0,
  });
  const { saved, remember, personNow } = desk;
  // Monitors set while the other app plays, waiting for it to hand the
  // desktop over (desktop sharing's take, §5.4): shown starting meanwhile.
  const taking = new Map<number, IWallpaperChoice>();
  const changeListeners = new Set<() => void>();
  let restorePending = saved.size > 0;
  let disposed = false;
  let conditions: Readonly<IDesktopConditions> = {
    locked: false,
    suspended: false,
    battery: false,
  };
  // A game of this listener's own is in front. The window says so, because
  // the profiles that decide what counts as a game are the window's.
  let gameInFront = false;
  // The Plus visualizer the graph shows, as the window last said: what every
  // monitor set to follow the graph goes to (`followGraph`). Not kept between
  // launches; the window says it again as soon as it opens.
  let graphLook: string | undefined;
  // The time of day the window asks of its scenes, as the window last said
  // (a number, or the clock): what every monitor following the graph draws
  // its scene at. Not kept either; the window says it again as it opens.
  let graphDaylight: TWallpaperDaylight | undefined;
  // The window's Brightness as a time of day, as the window last said it:
  // what a monitor set to follow Brightness on its own plays at. Not kept
  // either; the window says it as it opens.
  let brightnessDaylight: number | undefined;
  // The window's language, which a page's words are in (`setLocale`).
  let locale: LocaleCode = DEFAULT_LOCALE;
  // The window shows what this computer sends to another computer, and the
  // backgrounds show the same, so it answers them; the core hears only the
  // output (`WALLPAPER.soundFromWindow`).
  let soundFromWindow = false;
  const relay = createWallpaperAudioRelay();
  const cleanups: (() => void)[] = [];
  const hookedOwners = new WeakSet<WebContents>();
  const supported = () => process.platform === 'win32';
  const owns = (lookId: string) => deps.ownership.owns(lookId);
  /** Whether what this monitor plays is still this account's to play. */
  const surfaceOwned = (surface: IDesktopSurface) => owns(surface.lookId);
  const ownerContents = () => {
    const window = deps.getMainWindow();
    return window && !window.isDestroyed() ? window.webContents : undefined;
  };
  // Nothing to arrange where the desktop cannot take a background, and the
  // physical conversion exists on Windows only.
  const connectedDisplays = (): IWallpaperDisplay[] =>
    supported() && app.isReady()
      ? toWallpaperDisplays(
          screen.getAllDisplays(),
          screen.getPrimaryDisplay().id,
          (rect) => screen.dipToScreenRect(null, rect),
        )
      : [];

  const desktopHost =
    deps.sceneHost && supported()
      ? createDesktopHost(deps.sceneHost)
      : undefined;
  // What the C++ host says of the scene it draws, answered as a page's word
  // is (`surfaceDrawn`, `surfaceFailed` below, which bind it once they exist).
  const hostScene: {
    drawn: (surface: IDesktopSurface) => void;
    failed: (surface: IDesktopSurface, reason: TSceneFailure) => void;
  } = { drawn: () => undefined, failed: () => undefined };
  const backgrounds = createMonitorBackgrounds({
    executable: wallpaperHostPath,
    pauseReason: (cover) =>
      wallpaperPauseReason({
        ...conditions,
        pauseOnBattery,
        game: gameInFront,
        cover,
      }),
    performance: () => performance,
    cameraControl: () => cameraControl,
    tuning: (lookId) => tuning[lookId],
    daylight: () => graphDaylight,
    brightness: () => brightnessDaylight,
    locale: () => locale,
    onEmpty: () => relay.cancel(),
    // One engine on the desktop at a time: never a window of ours while the
    // other app plays it (desktop sharing, §5.1).
    ...(sharing
      ? {
          mayPlace: () => {
            sharing.beforePlace();
            return !sharing.holds();
          },
        }
      : {}),
    ...(desktopHost
      ? {
          nativeSurface: (surfaceOptions: IDesktopSurfaceOptions) => {
            const surface: IDesktopSurface = createNativeDesktopSurface({
              ...surfaceOptions,
              rect: screen.dipToScreenRect(null, surfaceOptions.bounds),
              host: desktopHost,
              onBattery: () => conditions.battery,
              onSceneDrawn: () => hostScene.drawn(surface),
              onSceneFailed: (reason) => hostScene.failed(surface, reason),
            });
            return surface;
          },
        }
      : {}),
  });

  const heardByCore = () => deps.desktopSound.serves() && !soundFromWindow;

  const state = (): IWallpaperState => {
    const displays = connectedDisplays();
    const shown = sharing
      ? screensWithPeer(
          backgrounds.screens(),
          displays,
          (display) => sharing.shownOn(display, displays),
          (displayId) => saved.get(displayId)?.choice,
        )
      : backgrounds.screens();
    return {
      supported: supported(),
      displays,
      // A monitor set while the other app hands the desktop over is starting,
      // as any set is.
      screens: [
        ...shown.filter((screen) => !taking.has(screen.displayId)),
        ...[...taking].map(([displayId, choice]): IWallpaperScreen => ({
          displayId,
          ...choice,
          phase: 'starting',
        })),
      ],
      pauseOnBattery,
      heardByCore: heardByCore(),
    };
  };

  /** The window is told what every monitor shows. */
  const publishWindow = () => {
    // The core listens exactly while a background follows the music, and the
    // window holds nothing for them while it does. One the C++ host draws
    // hears for itself and asks neither.
    const followsMusic = backgrounds.screens().some(screenNeedsSound);
    deps.desktopSound.want(!soundFromWindow && followsMusic);
    deps.holdWindow?.(followsMusic && !heardByCore());
    const owner = ownerContents();
    if (owner && !owner.isDestroyed()) {
      owner.send(WALLPAPER.changed, state());
    }
  };
  /** Something on the desktop changed: the window, and desktop sharing. */
  const publish = () => {
    publishWindow();
    changeListeners.forEach((listener) => listener());
  };
  backgrounds.onChange(publish);
  cleanups.push(deps.desktopSound.onServesChanged(() => publish()));

  const save = () => {
    deps.onBusy?.(saved.size > 0);
    try {
      deps.arrangement.write({
        pauseOnBattery,
        performance,
        cameraControl,
        tuning,
        screens: [...saved.values()],
        cleared: desk.cleared(),
      });
    } catch (error) {
      log.warn(`Desktop backgrounds could not be remembered: ${error}`);
    }
  };
  deps.onBusy?.(saved.size > 0);

  /**
   * Every monitor whose drawer a window-wide choice has changed — the host
   * and the page draw by different rules (`drawerFor` in `backgrounds.ts`)
   * — placed again, the one playing kept until the new one is on the desktop.
   */
  const moveToTheirDrawers = () => {
    const connected = screen.getAllDisplays();
    let moved = false;
    backgrounds.surfaces().forEach((surface) => {
      const choice = surface.choice();
      const display = connected.find((entry) => entry.id === surface.displayId);
      if (display && !backgrounds.drawsAlike(surface, choice)) {
        backgrounds.change(display, choice, surface.scene);
        moved = true;
      }
    });
    if (moved) {
      publish();
    }
  };

  /**
   * The window's performance choice for visualizers — the frame rate, the
   * resolution and its floor, the scaler and the smoothing. One setting for
   * every monitor, kept with the backgrounds so a monitor started at the next
   * launch draws by it before the window has said a word.
   *
   * Every field, because the page draws by every field: comparing the rate
   * and the size alone left a background on the scaler and the smoothing it
   * started with, on the desktop and in the file, until something else moved.
   */
  const setPerformance = (next: IScenePerformance) => {
    if (disposed || sameScenePerformance(next, performance)) {
      return;
    }
    performance = next;
    save();
    backgrounds.retunePerformance(next);
    // Auto and Balanced are drawn by a monitor's page, Full by the host.
    moveToTheirDrawers();
  };

  /**
   * How a scene's camera is moved, the window's choice: every monitor's page
   * turns by it and every helper reads its key. Kept with the backgrounds,
   * as the performance is.
   */
  const setCameraControl = (next: ISceneCameraControl) => {
    if (disposed || sameSceneCameraControl(next, cameraControl)) {
      return;
    }
    cameraControl = next;
    save();
    backgrounds.retuneCameraControl(next);
    // A camera circling on its own is drawn by a monitor's page, which the
    // C++ host cannot do yet.
    moveToTheirDrawers();
  };

  /**
   * What the listener set for each visualizer, as the window has it: the
   * controls, the timing and the band each one is drawn in. Every monitor
   * showing a look takes its part at once, and the band it lands on is
   * remembered as that monitor's, so the list and the next launch agree with
   * the desktop.
   *
   * The whole record arrives on any change: a look nobody tuned is absent,
   * and a monitor showing it goes back to what its maker built in.
   */
  const setTuning = (next: Record<string, IWallpaperTuning>) => {
    if (disposed || JSON.stringify(next) === JSON.stringify(tuning)) {
      return;
    }
    tuning = next;
    backgrounds.applyTuning((lookId) => tuning[lookId]);
    backgrounds.surfaces().forEach((surface) => {
      const entry = saved.get(surface.displayId);
      const choice = surface.choice();
      if (
        entry &&
        (entry.choice.wave.height !== choice.wave.height ||
          entry.choice.wave.position !== choice.wave.position)
      ) {
        saved.set(surface.displayId, { ...entry, choice });
      }
    });
    save();
    publish();
  };

  const failEverywhere = (error: TWallpaperError) => {
    if (backgrounds.failEverywhere(error)) {
      publish();
    }
  };

  /** Every monitor playing a look this account no longer owns stops. */
  const failUnowned = () => {
    const unowned = backgrounds
      .surfaces()
      .filter((surface) => !surfaceOwned(surface));
    unowned.forEach((surface) =>
      backgrounds.fail(surface.displayId, surface.choice(), 'not-entitled'),
    );
    if (unowned.length > 0) {
      publish();
    }
  };

  const watchOwner = (owner: WebContents) => {
    if (hookedOwners.has(owner)) {
      return;
    }
    hookedOwners.add(owner);
    owner.once('destroyed', () => failEverywhere('audio'));
    // A reloading window never answers the read it was sent; letting go of
    // it keeps every monitor asking, and the new page answers the next one.
    owner.on('render-process-gone', () => relay.cancel());
    owner.on('did-start-navigation', (_event, _url, inPlace, mainFrame) => {
      if (mainFrame && !inPlace) {
        relay.cancel();
      }
    });
  };

  /** Starts what a monitor was set to show, or says why it cannot. */
  const restore = (display: Display, choice: IWallpaperChoice) => {
    const scene = owns(choice.lookId)
      ? deps.loadScene(choice.lookId)
      : undefined;
    if (scene) {
      backgrounds.place(display, choice, scene);
    } else {
      backgrounds.fail(
        display.id,
        choice,
        owns(choice.lookId) ? 'missing-scene' : 'not-entitled',
      );
    }
  };

  /** Puts remembered backgrounds on the connected monitors they match. */
  const bringBack = (
    waiting: readonly ISavedScreen[],
    displays: readonly IWallpaperDisplay[],
  ) => {
    const { matches, missing } = matchSavedScreens(waiting, displays);
    const connected = screen.getAllDisplays();
    matches.forEach(({ saved: entry, display }) => {
      // Under the id the monitor has now, which a renumbering may have moved.
      saved.delete(entry.displayId);
      backgrounds.clear(entry.displayId);
      remember(display, entry.choice, entry);
      const target = connected.find((candidate) => candidate.id === display.id);
      if (target && backgrounds.lookOn(display.id) !== entry.choice.lookId) {
        restore(target, entry.choice);
      }
    });
    return { matched: matches.length, missing };
  };

  /**
   * Every monitor set to follow the graph, onto the Plus visualizer the graph
   * shows. Nothing moves while that visualizer cannot be loaded here, and a
   * monitor that is gone, or waiting on something a new scene cannot mend,
   * stays as it is: following never takes a background off the desktop. The
   * one it replaces plays until the new one has drawn, and the page
   * crossfades (`backgrounds.change`).
   */
  const followGraph = (): boolean => {
    // A monitor following the graph stops following while the other app
    // plays it, and follows again once FluidEQ plays it again.
    if (
      disposed ||
      !graphLook ||
      !app.isReady() ||
      !owns(graphLook) ||
      sharing?.holds() === true
    ) {
      return false;
    }
    const lookId = graphLook;
    const followers = [...saved.values()].filter(
      (entry) =>
        entry.choice.followsGraph === true && entry.choice.lookId !== lookId,
    );
    const scene = followers.length > 0 ? deps.loadScene(lookId) : undefined;
    if (!scene) {
      return false;
    }
    const connected = screen.getAllDisplays();
    const displays = connectedDisplays();
    let changed = false;
    followers.forEach((entry) => {
      const failure = backgrounds.failureOn(entry.displayId);
      const playing = backgrounds.surfaceOn(entry.displayId) !== undefined;
      const target = connected.find((item) => item.id === entry.displayId);
      const display = displays.find((item) => item.id === entry.displayId);
      if (
        !target ||
        !display ||
        !(
          playing ||
          (failure && MENDED_BY_ANOTHER_SCENE.includes(failure.error))
        )
      ) {
        return;
      }
      const choice: IWallpaperChoice = { ...entry.choice, lookId };
      backgrounds.change(target, choice, scene);
      remember(
        display,
        backgrounds.surfaceOn(entry.displayId)?.choice() ?? choice,
      );
      changed = true;
    });
    return changed;
  };

  /**
   * The Plus visualizer the graph shows now, as the window says each time it
   * changes to another one — by hand or by the graph's automatic switching.
   */
  const setGraphLook = (lookId: string) => {
    if (disposed || lookId === graphLook) {
      return;
    }
    graphLook = lookId;
    if (followGraph()) {
      save();
      publish();
    }
  };

  /**
   * The time of day the window asks of its scenes, each time it moves, or
   * the clock: the monitors following the graph turn with the window's own,
   * and the rest play their own time of day, or their scene's hour where
   * they have none (`monitorDaylight`). Nothing is saved;
   * the window says it again as soon as it opens.
   */
  const setGraphDaylight = (daylight: TWallpaperDaylight) => {
    if (disposed || daylight === graphDaylight) {
      return;
    }
    graphDaylight = daylight;
    backgrounds.applyDaylight();
  };

  /** The window's Brightness moved, for the monitors that follow it. */
  const setBrightnessDaylight = (daylight: number) => {
    if (disposed || daylight === brightnessDaylight) {
      return;
    }
    brightnessDaylight = daylight;
    backgrounds.applyDaylight();
  };

  /** The window's language changed: every page's words follow it. */
  const setLocale = (next: LocaleCode) => {
    if (disposed || next === locale) {
      return;
    }
    locale = next;
    backgrounds.applyLocale();
  };

  /**
   * What was on the desktop before FluidEQ last closed, back on the same
   * monitors. It waits for the window, whose page answers the monitors' audio
   * reads, and for the membership, which the account may confirm after launch.
   */
  const restoreSaved = () => {
    const owner = ownerContents();
    if (
      !restorePending ||
      disposed ||
      !supported() ||
      !app.isReady() ||
      !owner
    ) {
      return;
    }
    restorePending = false;
    watchOwner(owner);
    const bring = () => {
      const { missing } = bringBack([...saved.values()], connectedDisplays());
      // Still remembered, and listed as waiting for its monitor, with a Stop.
      missing.forEach((entry) =>
        backgrounds.fail(entry.displayId, entry.choice, 'missing-display'),
      );
      // The graph may have moved on since FluidEQ last closed, and said so
      // before these were back.
      followGraph();
      save();
      publish();
    };
    if (!sharing) {
      bring();
      return;
    }
    // With FluidWallpapers installed, the channel settles first, and with
    // nobody heard on it, its helper is looked for once (desktop sharing,
    // §5.5): what was saved waits, never a clock.
    sharing
      .launch()
      .then((go) => {
        if (go && !disposed) {
          bring();
        }
        sharing.restored();
        return undefined;
      })
      .catch((error: unknown) =>
        log.warn(`Desktop backgrounds were not brought back: ${error}`),
      );
  };

  /** Remembered monitors that could not start for one of `errors`, again. */
  const retryWaiting = (errors: readonly TWallpaperError[]): boolean => {
    if (disposed || !app.isReady()) {
      return false;
    }
    const connected = screen.getAllDisplays();
    let changed = false;
    backgrounds.failures().forEach(([displayId, failure]) => {
      const display = connected.find((entry) => entry.id === displayId);
      const scene =
        display &&
        saved.has(displayId) &&
        errors.includes(failure.error) &&
        owns(failure.choice.lookId)
          ? deps.loadScene(failure.choice.lookId)
          : undefined;
      if (display && scene) {
        backgrounds.place(display, failure.choice, scene);
        changed = true;
      }
    });
    return changed;
  };

  const start = (request: IWallpaperStart) => {
    if (disposed) {
      return;
    }
    const {
      displayIds,
      lookId,
      wave,
      motion,
      followsGraph,
      daylight,
      interactive,
    } = request;
    // Rebuilt field by field: what is kept, sent back and written to disk is
    // exactly these numbers, whatever else the request carried.
    const choice: IWallpaperChoice = {
      lookId,
      wave: { height: wave.height, position: wave.position },
      motion,
    };
    // Following the graph as the request says. Unsaid, a monitor already set
    // to this look keeps following if it did — the same look set again for
    // its wave or its motion — and one given a different look by name stops.
    // The monitor's own time of day as the request says, and unsaid, the
    // one it had, whatever it showed: the hour is the monitor's, not the
    // look's.
    const choiceFor = (displayId: number): IWallpaperChoice => {
      const kept = saved.get(displayId)?.choice;
      const follows =
        followsGraph ?? (kept?.lookId === lookId && kept.followsGraph === true);
      const ownDaylight = daylight ?? kept?.daylight;
      // Whether its scene answers the mouse, the same way: the request's
      // word, else what the monitor had.
      const mouse = interactive ?? kept?.interactive ?? true;
      // The person's pause stays through the same visualizer set again for
      // its wave, motion or time of day; another visualizer set by name plays.
      const held = kept?.lookId === lookId && kept.paused === true;
      return {
        ...choice,
        ...(follows ? { followsGraph: true } : {}),
        ...(mouse ? {} : { interactive: false }),
        ...(held ? { paused: true } : {}),
        ...(ownDaylight
          ? {
              daylight: {
                source: ownDaylight.source,
                daylight: ownDaylight.daylight,
              },
            }
          : {}),
      };
    };
    pauseOnBattery = request.pauseOnBattery;
    const owner = ownerContents();
    const scene = owns(lookId) ? deps.loadScene(lookId) : undefined;
    const chosenAt = personNow();
    if (sharing?.mustTake() === true && supported()) {
      // The other app plays the desktop and hands it over when asked: the
      // choice is kept, newest of all, and every monitor plays the desk once
      // it is ours (§5.4). One take for the whole set.
      const displays = connectedDisplays();
      displayIds.forEach((id) => {
        const display = displays.find((entry) => entry.id === id);
        if (display) {
          remember(display, choiceFor(id), chosenAt);
          taking.set(id, choiceFor(id));
        }
      });
      sharing
        .take()
        .then(() => {
          displayIds.forEach((id) => taking.delete(id));
          publish();
          return undefined;
        })
        .catch((error: unknown) =>
          log.warn(`Desktop background: the hand-over failed: ${error}`),
        );
    } else if (sharing?.holds() === true && supported()) {
      // The other app plays the desktop: the choice is kept, newest of all,
      // and plays wherever FluidEQ next plays this monitor.
      const displays = connectedDisplays();
      displayIds.forEach((id) => {
        const display = displays.find((entry) => entry.id === id);
        if (display) {
          remember(display, choiceFor(id), chosenAt);
        }
      });
    } else if (!supported() || !owns(lookId) || !owner || !scene) {
      let reason: TWallpaperError;
      if (!supported()) {
        reason = 'unsupported';
      } else if (!owns(lookId)) {
        reason = 'not-entitled';
      } else if (!owner) {
        reason = 'audio';
      } else {
        reason = 'missing-scene';
      }
      displayIds.forEach((id) => backgrounds.fail(id, choiceFor(id), reason));
    } else {
      watchOwner(owner);
      const connected = screen.getAllDisplays();
      const displays = connectedDisplays();
      displayIds.forEach((id) => {
        const target = connected.find((entry) => entry.id === id);
        const display = displays.find((entry) => entry.id === id);
        const chosen = choiceFor(id);
        if (!target || !display) {
          backgrounds.fail(id, chosen, 'missing-display');
          return;
        }
        const playing = backgrounds.surfaceOn(id);
        if (
          playing?.lookId === lookId &&
          sameScenePack(playing.scene.pack, scene.pack) &&
          // The C++ host and the page cannot take each other's scenes.
          backgrounds.drawsAlike(playing, chosen)
        ) {
          // Set again with another wave or motion, or to follow the graph or
          // not: the one already playing takes it, with no restart and no
          // blink. Only while it is the same scene: the Studio's "Set on
          // desktop" brings the look up to the stage first, and a retune kept
          // the version the monitor already had.
          playing.retune(chosen);
        } else {
          backgrounds.change(target, chosen, scene);
        }
        // Remembered once it is on the monitor: a request refused outright
        // is not something to bring back at the next launch.
        if (backgrounds.lookOn(id) === lookId) {
          // What it actually draws: a look tuned in the window lands on that
          // band, and the file has to agree with the desktop.
          remember(
            display,
            backgrounds.surfaceOn(id)?.choice() ?? chosen,
            chosenAt,
          );
        }
      });
      // Set to follow the graph while the graph shows another Plus
      // visualizer: it goes there now, not at the graph's next change.
      followGraph();
    }
    save();
    // The battery choice is one setting, so monitors already playing follow it.
    backgrounds.applyPolicy();
    publish();
  };

  const stop = (displayIds: readonly number[] | undefined) => {
    if (disposed) {
      return;
    }
    const ids = displayIds ?? [
      ...new Set([...backgrounds.ids(), ...saved.keys()]),
    ];
    const stoppedAt = personNow();
    const displays = connectedDisplays();
    if (sharing) {
      // Stop reaches the monitors the other app plays too (§5.7).
      const theirs = displays.filter(
        (display) =>
          !backgrounds.surfaceOn(display.id) &&
          sharing.shownOn(display, displays) !== undefined &&
          (displayIds === undefined || displayIds.includes(display.id)),
      );
      if (theirs.length > 0) {
        sharing.command('stop', displayIds === undefined ? 'all' : theirs);
        theirs.forEach((display) => {
          if (!ids.includes(display.id)) {
            desk.stopped(display.id, savedMonitorOf(display), stoppedAt);
          }
        });
      }
    }
    ids.forEach((id) => {
      backgrounds.clear(id);
      // Nothing there is the person's choice too, dated like a scene.
      const display = displays.find((entry) => entry.id === id);
      desk.stopped(id, display && savedMonitorOf(display), stoppedAt);
    });
    save();
    publish();
  };

  /**
   * "Reset all settings": nothing on any monitor, and the battery choice,
   * the performance and every visualizer's tuning as a new install has them.
   * Set before the stop, whose save writes them.
   */
  const reset = () => {
    if (disposed) {
      return;
    }
    ({ pauseOnBattery, performance, cameraControl } = EMPTY_ARRANGEMENT);
    tuning = {};
    stop(undefined);
    // As a new install: not even when each monitor was stopped.
    desk.forgetStops();
    save();
  };

  /**
   * A desktop page that could not draw. When the scene itself failed — its
   * code would not compile, or the GPU reset under one of its own frames —
   * the monitor says it was refused and the failure is written down with the
   * graph's. Kept as a renderer failure, a monitor changing shape or the next
   * launch ran the same code again, and a scene that resets the graphics
   * driver a few times a minute takes Windows down with it.
   */
  const surfaceFailed = (surface: IDesktopSurface, reason: unknown) => {
    // The page's scene loop already wrote why, in the driver's words
    // (`WALLPAPER.sceneFailure`); main writes only what it decided.
    const failed = (cause: TSceneFailureReason) =>
      deps.reportSceneFailure({
        lookId: surface.lookId,
        version: String(surface.scene.pack.version),
        reason: cause,
      });
    if (!isSceneFailure(reason)) {
      surface.fail('renderer');
      return;
    }
    // A version that will not compile is not the scene: the last version of
    // it that drew here takes its place, as it does in the graph, and the
    // monitor never shows a refusal for a scene that has a build to play.
    // Only a compile — a reset of the driver is the scene's frame, whatever
    // version it is, and stays refused.
    const display = screen
      .getAllDisplays()
      .find((entry) => entry.id === surface.displayId);
    const earlier =
      reason === 'compile' &&
      display !== undefined &&
      deps.sceneWouldNotBuild(surface.lookId, surface.scene.pack)
        ? deps.loadScene(surface.lookId)
        : undefined;
    if (display && earlier) {
      failed('stood-in');
      backgrounds.change(display, surface.choice(), earlier);
      publish();
      // The version that would not build is put right behind the earlier
      // one; a better copy reaches this monitor through the stores, as any
      // update does (`refreshScenes`).
      recover(surface.lookId);
      return;
    }
    surface.fail('refused');
    if (reason === 'compile') {
      recover(surface.lookId);
    }
  };

  /**
   * A look that would not build is put right from a better copy, and every
   * monitor refused for it plays it again (Ivan, 2026-11-11: "if it fails it
   * recovers"). A refusal is otherwise never tried again on its own
   * (`refreshScenes`): this is the one way back, and only for a copy that
   * is a different one, which the recovery alone keeps.
   */
  const recover = (lookId: string) => {
    deps
      .recoverScene?.(lookId)
      .then((kept) => {
        if (kept) {
          retryRefused(lookId);
        }
        return undefined;
      })
      .catch(() => undefined);
  };

  const retryRefused = (lookId: string) => {
    if (disposed || !app.isReady() || !owns(lookId)) {
      return;
    }
    const connected = screen.getAllDisplays();
    let changed = false;
    backgrounds.failures().forEach(([displayId, failure]) => {
      const display = connected.find((entry) => entry.id === displayId);
      const scene =
        display &&
        failure.error === 'refused' &&
        failure.choice.lookId === lookId
          ? deps.loadScene(lookId)
          : undefined;
      if (display && scene) {
        backgrounds.place(display, failure.choice, scene);
        changed = true;
      }
    });
    if (changed) {
      publish();
    }
  };

  /** A page drew the scene it was last given. */
  const surfaceDrawn = (surface: IDesktopSurface) => {
    deps.sceneDrawn(surface.lookId, surface.scene.pack);
  };
  hostScene.drawn = surfaceDrawn;
  hostScene.failed = surfaceFailed;

  const refreshScenes = () => {
    restoreSaved();
    sharing?.libraryChanged();
    if (disposed || !app.isReady()) {
      return;
    }
    // A visualizer installed again — or member scenes that finished loading
    // after launch — brings back the monitors that were waiting for it. Not a
    // refused one: that waits for the next launch or for somebody to set it,
    // so a scene that failed here is never started again on its own.
    let changed = retryWaiting(['missing-scene']);
    const connected = screen.getAllDisplays();
    backgrounds.surfaces().forEach((surface) => {
      const next = deps.loadScene(surface.lookId);
      if (!next) {
        backgrounds.fail(surface.displayId, surface.choice(), 'missing-scene');
        changed = true;
        return;
      }
      const display = connected.find((entry) => entry.id === surface.displayId);
      // An updated scene replaces the one on the desktop, as in the graph —
      // a Studio save of the listener's own scene among them. All of it, not
      // its version and shader alone: a Studio save keeps the version, and
      // one that changed a world, a control or a picture left the desktop on
      // the scene before (Ivan, 2026-11-09: "set on desktop from studio is
      // not setting last scene from studio").
      if (display && !sameScenePack(next.pack, surface.scene.pack)) {
        backgrounds.change(display, surface.choice(), next);
        changed = true;
      }
    });
    // The graph's visualizer may only now be one this can load — a member's
    // scene the store finished reading after launch.
    if (followGraph()) {
      save();
      changed = true;
    }
    if (changed) {
      publish();
    }
  };

  const displayAdded = () => {
    // A monitor plugged back in gets back the background it had.
    const waiting = backgrounds
      .failures()
      .filter(
        ([displayId, failure]) =>
          failure.error === 'missing-display' && saved.has(displayId),
      )
      .flatMap(([displayId]) => saved.get(displayId) ?? []);
    if (waiting.length > 0) {
      // Never onto a monitor that has a background of its own already.
      const waitingIds = new Set(waiting.map((entry) => entry.displayId));
      const taken = new Set([
        ...backgrounds.surfaces().map((surface) => surface.displayId),
        ...[...saved.keys()].filter((id) => !waitingIds.has(id)),
      ]);
      const { matched } = bringBack(
        waiting,
        connectedDisplays().filter((display) => !taken.has(display.id)),
      );
      // One brought back while it followed the graph goes where the graph is.
      const followed = followGraph();
      if (matched > 0 || followed) {
        save();
      }
    }
    publish();
  };
  const displayRemoved = (_event: unknown, display: Display) => {
    const surface = backgrounds.surfaceOn(display.id);
    if (surface) {
      backgrounds.fail(display.id, surface.choice(), 'missing-display');
    }
    publish();
  };
  const displayMetricsChanged = (
    _event: unknown,
    display: Display,
    changedMetrics: string[],
  ) => {
    // The work area moves with the taskbar and changes nothing drawn here.
    if (
      changedMetrics.includes('bounds') ||
      changedMetrics.includes('scaleFactor')
    ) {
      const surface = backgrounds.surfaceOn(display.id);
      const failure = backgrounds.failureOn(display.id);
      if (surface) {
        restore(display, surface.choice());
      } else if (failure && RETRIED_ON_DISPLAY_CHANGE.includes(failure.error)) {
        restore(display, failure.choice);
      }
    }
    publish();
  };

  cleanups.push(
    deps.ownership.subscribe(() => {
      failUnowned();
      restoreSaved();
      sharing?.libraryChanged();
      // A scene bought, or a membership back after lapsing, brings back what
      // had stopped for it.
      if (retryWaiting(['not-entitled', 'missing-scene'])) {
        publish();
      }
    }),
    deps.subscribeScenes(refreshScenes),
  );
  app
    .whenReady()
    .then(() => {
      if (disposed) {
        return undefined;
      }
      const watched = watchDesktopConditions(() => {
        backgrounds.applyPolicy();
        publish();
      });
      conditions = watched.conditions;
      screen.on('display-added', displayAdded);
      screen.on('display-removed', displayRemoved);
      screen.on('display-metrics-changed', displayMetricsChanged);
      cleanups.push(() => {
        watched.dispose();
        screen.removeListener('display-added', displayAdded);
        screen.removeListener('display-removed', displayRemoved);
        screen.removeListener('display-metrics-changed', displayMetricsChanged);
      });
      return undefined;
    })
    .catch((error: unknown) =>
      log.warn(`Desktop lifecycle unavailable: ${error}`),
    );

  /** Hold every screen still while a game is in front, and let go after. */
  const setGameInFront = (playing: boolean) => {
    if (playing === gameInFront) {
      return;
    }
    gameInFront = playing;
    backgrounds.applyPolicy();
    publish();
  };

  /**
   * The other app went, or turned out to play nothing: what was saved comes
   * back wherever nothing of FluidEQ's plays, as a launch brings it back.
   */
  const reclaim = () => {
    if (disposed || !supported() || !app.isReady() || !ownerContents()) {
      return;
    }
    const held = new Set(backgrounds.surfaces().map((each) => each.displayId));
    const free = connectedDisplays().filter((display) => !held.has(display.id));
    const waiting = [...saved.values()].filter(
      (entry) => !held.has(entry.displayId),
    );
    if (waiting.length === 0) {
      return;
    }
    bringBack(waiting, free);
    followGraph();
    save();
    publish();
  };

  const actions = createDeskActions({
    backgrounds,
    saved,
    remember,
    stopped: desk.stopped,
    personNow,
    restore,
    connected: () => screen.getAllDisplays(),
    displays: connectedDisplays,
    followGraph,
    save,
    publish,
  });

  /**
   * The person's Pause or Resume (`WALLPAPER.pause`): kept per monitor for
   * FluidEQ's own, and passed to the other app for the monitors it plays.
   */
  const pause = ({ displayIds, paused }: IWallpaperPause) => {
    if (disposed) {
      return;
    }
    const displays = connectedDisplays();
    const named = (id: number) =>
      displayIds === undefined || displayIds.includes(id);
    const theirs = sharing
      ? displays.filter(
          (display) =>
            named(display.id) &&
            !backgrounds.surfaceOn(display.id) &&
            sharing.shownOn(display, displays) !== undefined,
        )
      : [];
    if (sharing && theirs.length > 0) {
      sharing.command(
        paused ? 'pause' : 'resume',
        displayIds === undefined ? 'all' : theirs,
      );
    }
    actions.pause(
      [...saved.keys()].filter(
        (id) => named(id) && !theirs.some((display) => display.id === id),
      ),
      paused,
    );
  };

  sharing?.attach({
    displays: connectedDisplays,
    savedScreens: () => [...saved.values()],
    clearedScreens: desk.cleared,
    ownScreens: () => backgrounds.screens(),
    held: () => backgrounds.surfaces().map((surface) => surface.displayId),
    lend: () => {
      backgrounds.releaseAll();
      publish();
    },
    reclaim,
    applyDesk: actions.applyDesk,
    playable: (lookId) => owns(lookId) && deps.loadScene(lookId) !== undefined,
    pauseHeld: actions.pauseHeld,
    stopHeld: actions.stopHeld,
    sharingChanged: publishWindow,
    onChange: (listener) => {
      changeListeners.add(listener);
      return () => changeListeners.delete(listener);
    },
  });

  return {
    state,
    start,
    stop,
    pause,
    reset,
    setGameInFront,
    setPerformance,
    setCameraControl,
    setTuning,
    setGraphLook,
    setGraphDaylight,
    setBrightnessDaylight,
    setLocale,
    restoreSaved,
    failEverywhere,
    failUnowned,
    surfaceFailed,
    surfaceDrawn,
    surfaceOwned,
    ownerContents,
    surfaceFor: backgrounds.surfaceFor,
    /**
     * The core's newest frame, or, where it cannot hear, the window's: one
     * read of the window serves every monitor asking for the same frame. A
     * calm background is never given the music, whatever its page asks for.
     */
    requestAudio: (
      surface: IDesktopSurface,
    ): Promise<IWallpaperAudio | undefined> | undefined => {
      if (surface.phase() === 'paused' || surface.choice().motion !== 'music') {
        return undefined;
      }
      if (heardByCore()) {
        return deps.desktopSound.read();
      }
      const owner = ownerContents();
      return owner ? relay.request(owner) : undefined;
    },
    /** What the window shows is what this computer sends to another. */
    setSoundFromWindow: (next: boolean) => {
      if (next === soundFromWindow) {
        return;
      }
      soundFromWindow = next;
      publish();
    },
    acceptAudio: (raw: unknown) => relay.accept(raw),
    /** The C++ host drawing backgrounds, while it runs: a row of its own. */
    desktopScenesPid: () => desktopHost?.pid(),
    /** Reads sent before the page was listening were never answered. */
    audioReady: () => relay.cancel(),
    dispose: () => {
      if (disposed) {
        return;
      }
      disposed = true;
      deps.desktopSound.want(false);
      deps.holdWindow?.(false);
      backgrounds.dispose();
      // Every helper of ours is off the desktop by now: the other app may
      // carry the desk on (desktop sharing, §5.2.3).
      sharing?.bye();
      changeListeners.clear();
      cleanups.forEach((cleanup) => cleanup());
    },
  };
};
