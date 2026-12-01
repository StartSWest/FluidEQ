import fs from 'fs';
import path from 'path';
import {
  DEFAULT_SCENE_PERFORMANCE,
  normalizeScenePerformance,
  type IScenePerformance,
} from '../../common/scenePerformance';
import {
  DEFAULT_SCENE_CAMERA_CONTROL,
  normalizeSceneCameraControl,
  type ISceneCameraControl,
} from '../../common/sceneCameraControl';
import {
  DEFAULT_WALLPAPER_WAVE,
  MAX_WALLPAPER_DISPLAYS,
  isWallpaperDaylightChoice,
  isWallpaperLookId,
  isWallpaperMotion,
  isWallpaperTuningMap,
  isWallpaperWave,
  type IWallpaperChoice,
  type IWallpaperDisplay,
  type IWallpaperTuning,
} from '../../common/wallpaper';
import {
  DEFAULT_WALLPAPER_FRAME_RATE,
  isWallpaperFrameRate,
  wallpaperFrameRateFrom,
  type TWallpaperFrameRate,
} from '../../common/wallpaperFrameRate';
import { APP_IDS, type TAppId } from '../../common/desktopShare/protocol';
import writeFileAtomically from '../atomicWrite';

const FILE_NAME = 'desktop-backgrounds.json';

/** A monitor as it stood when a visualizer was set on it, to find it again. */
export interface ISavedMonitor {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * When the person chose what a monitor shows, and in which app: desktop
 * sharing's `claimedAt` and `chosenIn` (FluidWallpapers' one-engine design,
 * §5.3.1), which decide whose choice a monitor plays when FluidEQ and
 * FluidWallpapers both have one. 0 is unknown: a file written before the
 * dates were kept, or a choice nobody made by hand.
 */
export interface ISavedDate {
  claimedAt: number;
  chosenIn: TAppId;
}

export interface ISavedScreen extends ISavedDate {
  displayId: number;
  choice: IWallpaperChoice;
  monitor: ISavedMonitor;
}

/**
 * A monitor the person stopped, and when: nothing on it is a choice too, and
 * an older scene the other app still remembers for it must not come back
 * over it.
 */
export interface ISavedClear extends ISavedDate {
  displayId: number;
  monitor: ISavedMonitor;
}

/** Nothing known of when it was chosen. */
export const UNDATED: ISavedDate = { claimedAt: 0, chosenIn: 'fluideq' };

/** What each monitor was last set to show, and the one battery choice. */
export interface IWallpaperArrangement {
  pauseOnBattery: boolean;
  /**
   * The window's scene choice: every monitor draws at its quality, and its
   * frame rate is what the backgrounds' own `frameRate` started from.
   */
  performance: IScenePerformance;
  /** How often every background draws, apart from the graph's rate. */
  frameRate: TWallpaperFrameRate;
  /**
   * How a scene's camera is moved, the window's choice: kept so a background
   * brought back at launch turns as the window does before it has said so.
   */
  cameraControl: ISceneCameraControl;
  /**
   * What the listener set for each visualizer, by look id. Kept here so a
   * background brought back at launch is drawn as they tuned it before the
   * window has read its own store.
   */
  tuning: Record<string, IWallpaperTuning>;
  screens: ISavedScreen[];
  /** Monitors stopped by the person, dated; none on a monitor with a screen. */
  cleared: ISavedClear[];
}

export interface IArrangementStore {
  read(): IWallpaperArrangement;
  write(arrangement: IWallpaperArrangement): void;
}

/** A new install's: no backgrounds, and every choice as it starts. */
export const EMPTY_ARRANGEMENT: IWallpaperArrangement = {
  pauseOnBattery: true,
  performance: DEFAULT_SCENE_PERFORMANCE,
  frameRate: DEFAULT_WALLPAPER_FRAME_RATE,
  cameraControl: DEFAULT_SCENE_CAMERA_CONTROL,
  tuning: {},
  screens: [],
  cleared: [],
};

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null;

const isSavedMonitor = (raw: unknown): raw is ISavedMonitor =>
  isRecord(raw) &&
  typeof raw.label === 'string' &&
  raw.label.length <= 256 &&
  [raw.x, raw.y, raw.width, raw.height].every(Number.isSafeInteger) &&
  Number(raw.width) > 0 &&
  Number(raw.height) > 0;

/** One monitor as the file lays it out: flat, its choice beside its monitor. */
interface IStoredScreen {
  displayId: number;
  lookId: string;
  wave?: unknown;
  motion?: unknown;
  followsGraph?: unknown;
  daylight?: unknown;
  interactive?: unknown;
  paused?: unknown;
  claimedAt?: unknown;
  chosenIn?: unknown;
  monitor: ISavedMonitor;
}

/** A stopped monitor as the file lays it out. */
interface IStoredClear {
  displayId: number;
  claimedAt: number;
  chosenIn: TAppId;
  monitor: ISavedMonitor;
}

const isClaimedAt = (raw: unknown): raw is number =>
  typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0;

const isChosenIn = (raw: unknown): raw is TAppId =>
  APP_IDS.some((app) => app === raw);

// Files written before backgrounds kept a wave, or a motion, have none, and
// meant the whole band following the music: what those were drawn with. One
// written before a monitor could follow the graph meant one that did not, and
// one written before the dates were kept is a choice of unknown age.
const isStoredScreen = (raw: unknown): raw is IStoredScreen =>
  isRecord(raw) &&
  Number.isSafeInteger(raw.displayId) &&
  isWallpaperLookId(raw.lookId) &&
  (raw.wave === undefined || isWallpaperWave(raw.wave)) &&
  (raw.motion === undefined || isWallpaperMotion(raw.motion)) &&
  (raw.followsGraph === undefined || typeof raw.followsGraph === 'boolean') &&
  (raw.claimedAt === undefined || isClaimedAt(raw.claimedAt)) &&
  (raw.chosenIn === undefined || isChosenIn(raw.chosenIn)) &&
  isSavedMonitor(raw.monitor);

const isStoredClear = (raw: unknown): raw is IStoredClear =>
  isRecord(raw) &&
  Number.isSafeInteger(raw.displayId) &&
  isClaimedAt(raw.claimedAt) &&
  isChosenIn(raw.chosenIn) &&
  isSavedMonitor(raw.monitor);

const monitorOf = (monitor: ISavedMonitor): ISavedMonitor => ({
  label: monitor.label,
  x: monitor.x,
  y: monitor.y,
  width: monitor.width,
  height: monitor.height,
});

/**
 * The stopped monitors a file lists, or none when the list is unreadable:
 * losing when a monitor was stopped costs a tie, never a background.
 */
const clearedOf = (raw: unknown, screens: readonly ISavedScreen[]) => {
  if (
    !Array.isArray(raw) ||
    raw.length > MAX_WALLPAPER_DISPLAYS ||
    !raw.every(isStoredClear)
  ) {
    return [];
  }
  const taken = new Set(screens.map((entry) => entry.displayId));
  return raw
    .filter((entry) => !taken.has(entry.displayId))
    .map((entry): ISavedClear => ({
      displayId: entry.displayId,
      claimedAt: entry.claimedAt,
      chosenIn: entry.chosenIn,
      monitor: monitorOf(entry.monitor),
    }))
    .filter(
      (entry, index, all) =>
        all.findIndex((other) => other.displayId === entry.displayId) === index,
    );
};

/** The file is read back as untrusted: anything but what this module writes is ignored whole. */
export const parseArrangement = (
  raw: unknown,
): IWallpaperArrangement | undefined => {
  if (
    !isRecord(raw) ||
    raw.version !== 1 ||
    typeof raw.pauseOnBattery !== 'boolean' ||
    !Array.isArray(raw.screens) ||
    raw.screens.length > MAX_WALLPAPER_DISPLAYS ||
    !raw.screens.every(isStoredScreen)
  ) {
    return undefined;
  }
  const screens = raw.screens.map((entry: IStoredScreen): ISavedScreen => ({
    displayId: entry.displayId,
    choice: {
      lookId: entry.lookId,
      wave: isWallpaperWave(entry.wave)
        ? { height: entry.wave.height, position: entry.wave.position }
        : DEFAULT_WALLPAPER_WAVE,
      motion: isWallpaperMotion(entry.motion) ? entry.motion : 'music',
      ...(entry.followsGraph === true ? { followsGraph: true } : {}),
      // A time of day this version cannot read is no choice, and the scene
      // keeps its author's hour: never a reason to drop the monitor.
      ...(isWallpaperDaylightChoice(entry.daylight)
        ? {
            daylight: {
              source: entry.daylight.source,
              daylight: entry.daylight.daylight,
            },
          }
        : {}),
      // Only "off" is ever written; anything else, a file from before the
      // switch included, is a scene that answers the mouse.
      ...(entry.interactive === false ? { interactive: false } : {}),
      // The person's pause: only "paused" is ever written.
      ...(entry.paused === true ? { paused: true } : {}),
    },
    claimedAt: isClaimedAt(entry.claimedAt) ? entry.claimedAt : 0,
    chosenIn: isChosenIn(entry.chosenIn) ? entry.chosenIn : 'fluideq',
    monitor: monitorOf(entry.monitor),
  }));
  if (
    new Set(screens.map((entry) => entry.displayId)).size !== screens.length
  ) {
    return undefined;
  }
  // Files written before the choice existed have none, and meant what a
  // fresh install means.
  const performance = normalizeScenePerformance(raw.performance);
  return {
    pauseOnBattery: raw.pauseOnBattery,
    performance,
    // Files written before the backgrounds had a rate of their own drew at
    // the window's: a cap somebody set there stays, the every-frame start
    // nobody chose becomes thirty (`wallpaperFrameRateFrom`).
    frameRate: isWallpaperFrameRate(raw.frameRate)
      ? raw.frameRate
      : wallpaperFrameRateFrom(performance.frameRate),
    // Files written before the choice existed meant Ctrl and a drag.
    cameraControl: normalizeSceneCameraControl(raw.cameraControl),
    // A tuning of an unknown shape is nothing tuned, never a reason to drop
    // every monitor's background with it.
    tuning: isWallpaperTuningMap(raw.tuning) ? raw.tuning : {},
    screens,
    cleared: clearedOf(raw.cleared, screens),
  };
};

const storedScreenOf = ({
  displayId,
  choice,
  claimedAt,
  chosenIn,
  monitor,
}: ISavedScreen): IStoredScreen => ({
  displayId,
  ...choice,
  claimedAt,
  chosenIn,
  monitor,
});

export const createArrangementStore = (
  userDataDir: string,
  logger: { warn(message: string): void },
): IArrangementStore => {
  const filePath = path.join(userDataDir, FILE_NAME);
  return {
    read: () => {
      let text: string;
      try {
        text = fs.readFileSync(filePath, 'utf8');
      } catch (error) {
        // No file is every launch before the first background is set.
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
          logger.warn(`Desktop backgrounds could not be read: ${error}`);
        }
        return EMPTY_ARRANGEMENT;
      }
      let parsed: IWallpaperArrangement | undefined;
      try {
        parsed = parseArrangement(JSON.parse(text));
      } catch (error) {
        logger.warn(`Desktop backgrounds file is not JSON: ${error}`);
        return EMPTY_ARRANGEMENT;
      }
      if (!parsed) {
        logger.warn('Desktop backgrounds file has an unknown shape; ignored.');
        return EMPTY_ARRANGEMENT;
      }
      return parsed;
    },
    write: ({
      pauseOnBattery,
      performance,
      frameRate,
      cameraControl,
      tuning,
      screens,
      cleared,
    }) =>
      writeFileAtomically(
        filePath,
        `${JSON.stringify(
          {
            version: 1,
            pauseOnBattery,
            performance,
            frameRate,
            cameraControl,
            tuning,
            screens: screens.map(storedScreenOf),
            cleared: cleared.map((entry): IStoredClear => ({
              displayId: entry.displayId,
              claimedAt: entry.claimedAt,
              chosenIn: entry.chosenIn,
              monitor: entry.monitor,
            })),
          },
          null,
          2,
        )}\n`,
      ),
  };
};

export const savedMonitorOf = (display: IWallpaperDisplay): ISavedMonitor => ({
  label: display.label,
  x: display.x,
  y: display.y,
  width: display.width,
  height: display.height,
});

export interface IScreenMatch<T = ISavedScreen> {
  saved: T;
  display: IWallpaperDisplay;
}

/**
 * Which connected monitor each remembered background belongs on.
 *
 * Chromium names a monitor after the output Windows reports it on
 * (`\\.\DISPLAY5`), and a driver update or a cable moved to another port
 * renumbers the outputs. So a monitor is found by its id first; failing that,
 * as the same model at the same resolution, nearest to where it stood; and
 * failing that, as the same resolution in the same place. Two monitors never
 * take the same background, and one that is found nowhere is left missing.
 */
export const matchSavedScreens = <
  T extends Pick<ISavedScreen, 'displayId' | 'monitor'> = ISavedScreen,
>(
  saved: readonly T[],
  displays: readonly IWallpaperDisplay[],
): { matches: IScreenMatch<T>[]; missing: T[] } => {
  const free = new Map(displays.map((display) => [display.id, display]));
  const matches: IScreenMatch<T>[] = [];
  const claim = (entry: T, display: IWallpaperDisplay) => {
    free.delete(display.id);
    matches.push({ saved: entry, display });
  };
  const unmatched: T[] = [];
  saved.forEach((entry) => {
    const display = free.get(entry.displayId);
    if (display) {
      claim(entry, display);
    } else {
      unmatched.push(entry);
    }
  });
  const missing: T[] = [];
  unmatched.forEach((entry) => {
    const { monitor } = entry;
    const distance = (display: IWallpaperDisplay) =>
      Math.hypot(display.x - monitor.x, display.y - monitor.y);
    const nearest = [...free.values()]
      .filter(
        (display) =>
          display.width === monitor.width &&
          display.height === monitor.height &&
          ((monitor.label !== '' && display.label === monitor.label) ||
            (display.x === monitor.x && display.y === monitor.y)),
      )
      .sort((a, b) => distance(a) - distance(b))[0];
    if (nearest) {
      claim(entry, nearest);
    } else {
      missing.push(entry);
    }
  });
  return { matches, missing };
};
