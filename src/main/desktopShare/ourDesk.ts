/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  answersMouse,
  type IWallpaperChoice,
  type IWallpaperDisplay,
  type IWallpaperScreen,
  type IWallpaperTuning,
} from '../../common/wallpaper';
import {
  cleanText,
  MAX_LABEL,
  MAX_MONITORS,
  MAX_TUNING_MS,
  MAX_TUNING_PARAMS,
  MAX_TUNING_VALUE,
  rectsIntersect,
  TUNING_PARAM_ID,
  type IDeskMonitor,
  type IPlay,
  type IPlayTuning,
  type IRect,
  type IShareScene,
  type IStateMessage,
  type TMonitorStatus,
} from '../../common/desktopShare/protocol';
import {
  matchSavedScreens,
  UNDATED,
  type ISavedClear,
  type ISavedDate,
  type ISavedScreen,
} from '../wallpaper/arrangement';

/**
 * FluidEQ's desk as desktop sharing says it (FluidWallpapers' one-engine
 * design, §5.3.1): every monitor once, with what FluidEQ's helper plays there,
 * else what was saved for it, each dated. Pure: the coordinator hands in the
 * manager's side as it is now.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

/** What the desk is made from, as the manager has it now. */
export interface IOurDeskInput {
  displays: readonly IWallpaperDisplay[];
  saved: readonly ISavedScreen[];
  cleared: readonly ISavedClear[];
  /** FluidEQ's own screens, failures included (`backgrounds.screens()`). */
  own: readonly IWallpaperScreen[];
  /** Our scene for the other app, or none when it cannot be said. */
  sceneOf(lookId: string): IShareScene | undefined;
  /** How every background of ours draws; absent, the state says neither. */
  playSettings?: TPlaySettings;
  /** The person's tuning of a look; absent, the state carries none. */
  tuningOf?(lookId: string): IWallpaperTuning | undefined;
}

/** A monitor as the protocol names it: physical pixels, as Windows has them. */
export const rectOf = (display: IWallpaperDisplay): IRect => ({
  x: display.x,
  y: display.y,
  width: display.width,
  height: display.height,
});

const isRect = (rect: IRect): boolean =>
  [rect.x, rect.y, rect.width, rect.height].every(Number.isSafeInteger) &&
  rect.width >= 1 &&
  rect.height >= 1 &&
  rect.width <= 65_535 &&
  rect.height <= 65_535;

/**
 * The monitors, each once and at most `MAX_MONITORS`: a clone of one already
 * said (Windows' Duplicate) is passed over, since a `state` lists no two
 * monitors that overlap.
 */
export const screensOf = (
  displays: readonly IWallpaperDisplay[],
): IWallpaperDisplay[] => {
  const kept: IWallpaperDisplay[] = [];
  displays.forEach((display) => {
    if (
      kept.length < MAX_MONITORS &&
      isRect(rectOf(display)) &&
      !kept.some((each) => rectsIntersect(rectOf(each), rectOf(display)))
    ) {
      kept.push(display);
    }
  });
  return kept;
};

/** How every background of FluidEQ's draws, as it travels in `IPlay`. */
export type TPlaySettings = Pick<IPlay, 'frameRate' | 'quality'>;

const within = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * The person's tuning of a look as the protocol carries it, every value held
 * to its rules (`IPlayTuning`): a control the rules refuse is left out
 * rather than costing the whole tuning, which a receiver drops whole. None
 * where nothing is left.
 */
export const playTuningOf = (
  tuning: IWallpaperTuning | undefined,
): IPlayTuning | undefined => {
  if (!tuning) {
    return undefined;
  }
  const params = Object.entries(tuning.params ?? {})
    .filter(
      ([id, value]) =>
        TUNING_PARAM_ID.test(id) &&
        Number.isFinite(value) &&
        Math.abs(value) <= MAX_TUNING_VALUE,
    )
    .slice(0, MAX_TUNING_PARAMS);
  const timing = (value: number | undefined) =>
    value !== undefined && Number.isFinite(value)
      ? within(value, 0, MAX_TUNING_MS)
      : undefined;
  const attack = timing(tuning.response?.attack);
  const release = timing(tuning.response?.release);
  const { wave } = tuning;
  const played: IPlayTuning = {
    ...(params.length > 0 ? { params: Object.fromEntries(params) } : {}),
    ...(attack !== undefined || release !== undefined
      ? {
          response: {
            ...(attack !== undefined ? { attack } : {}),
            ...(release !== undefined ? { release } : {}),
          },
        }
      : {}),
    ...(wave && Number.isFinite(wave.height) && Number.isFinite(wave.position)
      ? {
          wave: {
            height: within(wave.height, 0, 1),
            position: within(wave.position, 0, 1),
          },
        }
      : {}),
  };
  return Object.keys(played).length > 0 ? played : undefined;
};

/**
 * How a monitor's scene is drawn, for the next player: its motion, hour and
 * mouse, the rate and quality every background of FluidEQ's draws at, and
 * the person's tuning of that look, which the other app plays that monitor
 * with (engine priority, Ivan 2026-11-30).
 */
export const playOf = (
  choice: IWallpaperChoice,
  settings?: TPlaySettings,
  tuning?: IWallpaperTuning,
): IPlay => ({
  input: choice.motion === 'calm' ? 'calm' : 'music',
  // Only a time of day set by hand is a number the other app can take; the
  // window's Brightness and the clock are FluidEQ's own to follow.
  ...(choice.daylight?.source === 'own' &&
  choice.followsGraph !== true &&
  Number.isFinite(choice.daylight.daylight)
    ? {
        daylight: Math.min(
          100,
          Math.max(0, Math.round(choice.daylight.daylight)),
        ),
      }
    : {}),
  interactive: answersMouse(choice),
  ...(settings?.frameRate ? { frameRate: settings.frameRate } : {}),
  ...(settings?.quality ? { quality: settings.quality } : {}),
  ...tuningPart(playTuningOf(tuning)),
});

/** `{ tuning }`, or nothing for none. */
function tuningPart(tuning: IPlayTuning | undefined): Pick<IPlay, 'tuning'> {
  return tuning ? { tuning } : {};
}

const STATUS: Partial<Record<IWallpaperScreen['phase'], TMonitorStatus>> = {
  starting: 'starting',
  running: 'live',
  paused: 'paused',
};

/** Each connected monitor's saved entry and stop, by its id now. */
export const datedOn = (
  input: Pick<IOurDeskInput, 'displays' | 'saved' | 'cleared'>,
): {
  saved: Map<number, ISavedScreen>;
  cleared: Map<number, ISavedClear>;
} => {
  const saved = new Map(
    matchSavedScreens(input.saved, input.displays).matches.map(
      ({ saved: entry, display }) => [display.id, entry],
    ),
  );
  const free = input.displays.filter((display) => !saved.has(display.id));
  const cleared = new Map(
    matchSavedScreens(input.cleared, free).matches.map(
      ({ saved: entry, display }) => [display.id, entry],
    ),
  );
  return { saved, cleared };
};

/** One saved choice as a desk monitor's body; an id we cannot say is undated. */
const savedBody = (
  input: IOurDeskInput,
  entry: ISavedScreen | undefined,
  stop: ISavedClear | undefined,
): Omit<IDeskMonitor, 'rect' | 'status'> => {
  if (entry) {
    const scene = input.sceneOf(entry.choice.lookId);
    const date: ISavedDate = scene ? entry : UNDATED;
    return {
      claimedAt: date.claimedAt,
      chosenIn: date.chosenIn,
      ...(scene
        ? {
            scene,
            play: playOf(
              entry.choice,
              input.playSettings,
              input.tuningOf?.(entry.choice.lookId),
            ),
          }
        : {}),
    };
  }
  const date = stop ?? UNDATED;
  return { claimedAt: date.claimedAt, chosenIn: date.chosenIn };
};

/** FluidEQ's desk as the other app reads it. */
export const ourState = (input: IOurDeskInput): IStateMessage => {
  const { saved, cleared } = datedOn(input);
  const monitors = screensOf(input.displays).map((display): IDeskMonitor => {
    const label = cleanText(display.label, MAX_LABEL);
    const head = {
      rect: rectOf(display),
      displayId: String(display.id),
      ...(label ? { label } : {}),
    };
    const entry = saved.get(display.id);
    const screen = input.own.find((each) => each.displayId === display.id);
    const status = screen ? STATUS[screen.phase] : undefined;
    const scene = screen && status ? input.sceneOf(screen.lookId) : undefined;
    if (!screen || !status || !scene) {
      return {
        ...head,
        status: 'saved',
        ...savedBody(input, entry, cleared.get(display.id)),
      };
    }
    // Dated when it is the saved choice; a scene nobody chose is undated.
    const date: ISavedDate =
      entry?.choice.lookId === screen.lookId ? entry : UNDATED;
    return {
      ...head,
      status,
      claimedAt: date.claimedAt,
      chosenIn: date.chosenIn,
      scene,
      play: playOf(screen, input.playSettings, input.tuningOf?.(screen.lookId)),
    };
  });
  // Every helper of ours counts, whether or not its monitor could be said.
  const helpers = input.own.flatMap((screen) => STATUS[screen.phase] ?? []);
  let engine: IStateMessage['engine'] = 'off';
  if (helpers.some((status) => status !== 'starting')) {
    engine = 'on';
  } else if (helpers.length > 0) {
    engine = 'starting';
  }
  return { type: 'state', engine, monitors };
};
