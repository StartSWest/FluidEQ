/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  carryOnDesk,
  matchRect,
  mergeDesk,
  sameRect,
  type IDeskMonitor,
} from '../../common/desktopShare/protocol';
import {
  DEFAULT_WALLPAPER_WAVE,
  type IWallpaperChoice,
} from '../../common/wallpaper';
import type { ISavedDate, ISavedScreen } from '../wallpaper/arrangement';
import type { IDeskPlan, TDeskStep } from '../wallpaper/sharing';
import {
  datedOn,
  ourState,
  rectOf,
  screensOf,
  type IOurDeskInput,
} from './ourDesk';

/**
 * What FluidEQ plays on each monitor when it takes the desktop over or
 * carries it on, and which of the other app's newer choices it adopts
 * (FluidWallpapers' one-engine design, §5.4-§5.6). Pure: the coordinator
 * hands in the desks and what FluidEQ's library plays.
 *
 * FluidEQ's own, not one of the files copied from FluidWallpapers.
 */

/**
 * Whose choice wins a tie between the other app's desk and ours: its
 * running desk (a take granted, carry-on), or ours (the launch, where
 * neither played).
 */
export type TTieKeeps = 'desk' | 'ours';

export interface IPlanInput extends IOurDeskInput {
  /** FluidEQ's library plays this look here now, under this account. */
  playable(lookId: string): boolean;
  /**
   * One of the member's own scenes (`local`) that FluidEQ plays here: the
   * very pack it sent FluidWallpapers (engine priority, §8.3). Absent, no
   * `local` scene is played from the other app's desk.
   */
  holdsLocal?(lookId: string): boolean;
}

/**
 * The other app's choice for a monitor as one of FluidEQ's: its scene, and
 * how it played it where FluidEQ can draw it so (`play`, advisory); the
 * monitor's own band, and its own time of day where the other app said none.
 * A different scene chosen by name does not follow the graph, as in FluidEQ.
 * The rate the other app played at is taken here too once the shared `IPlay`
 * carries one (`backgroundPerformance` in `wallpaperFrameRate.ts`).
 */
export const choiceOf = (
  monitor: IDeskMonitor,
  lookId: string,
  kept: IWallpaperChoice | undefined,
): IWallpaperChoice => {
  const { play } = monitor;
  const daylight =
    play?.daylight === undefined
      ? kept?.daylight
      : { source: 'own' as const, daylight: play.daylight };
  return {
    lookId,
    wave: kept?.wave ?? DEFAULT_WALLPAPER_WAVE,
    motion: play?.input === 'calm' ? 'calm' : 'music',
    ...(daylight ? { daylight } : {}),
    ...(play?.interactive === false ? { interactive: false } : {}),
  };
};

/** When, and in which app, a desk monitor's choice was made: nothing else. */
const dateOf = (monitor: IDeskMonitor): ISavedDate => ({
  claimedAt: monitor.claimedAt,
  chosenIn: monitor.chosenIn,
});

/** Our saved desk alone, every monitor `saved`, as `mergeDesk` takes it. */
const ourSaved = (input: IOurDeskInput): IDeskMonitor[] =>
  ourState({ ...input, own: [] }).monitors;

/**
 * Every monitor of the desk FluidEQ is about to play, by the carry-on rule:
 * per monitor the newer of the two desks' choices (ties to `tieKeeps`), the
 * scene where FluidEQ's library plays it, else FluidEQ's own last choice
 * there, else nothing — and a monitor the desk has nothing on, by the
 * person's choice, stopped. Silently, whatever cannot play (Ivan's
 * decision 1).
 */
export const planDesk = (
  input: IPlanInput,
  theirDesk: readonly IDeskMonitor[],
  tieKeeps: TTieKeeps,
): IDeskPlan => {
  const shown = screensOf(input.displays);
  const rects = shown.map(rectOf);
  const ours = ourSaved(input);
  const merged =
    tieKeeps === 'desk'
      ? mergeDesk(rects, theirDesk, ours)
      : mergeDesk(rects, ours, theirDesk);
  const { saved } = datedOn(input);
  const own = shown.flatMap((display) => {
    const entry = saved.get(display.id);
    return entry
      ? [{ rect: rectOf(display), lookId: entry.choice.lookId }]
      : [];
  });
  const carried = carryOnDesk(
    rects,
    merged,
    own,
    input.playable,
    input.holdsLocal,
  );
  const plan: IDeskPlan = new Map();
  carried.forEach((screen, index) => {
    const display = shown[index];
    if (!display) {
      return;
    }
    const entry = saved.get(display.id);
    const monitor = merged.find((each) => sameRect(each.rect, screen.rect));
    let step: TDeskStep = { kind: 'keep' };
    if (screen.from === 'stopped' && monitor) {
      step = { kind: 'stop', date: dateOf(monitor) };
    } else if (screen.from === 'own') {
      step = { kind: 'ours' };
    } else if (screen.from === 'desk' && monitor && screen.lookId) {
      // Our own choice, merged back: played as we saved it.
      const isOurs =
        entry !== undefined &&
        entry.choice.lookId === screen.lookId &&
        entry.claimedAt === monitor.claimedAt &&
        entry.chosenIn === monitor.chosenIn;
      step = isOurs
        ? { kind: 'ours' }
        : {
            kind: 'choice',
            choice: choiceOf(monitor, screen.lookId, entry?.choice),
            date: dateOf(monitor),
          };
    }
    plan.set(display.id, step);
  });
  return plan;
};

/** What one of the other app's choices is, to ask about it once. */
export const choiceKey = (displayId: number, monitor: IDeskMonitor): string =>
  `${displayId}|${monitor.claimedAt}|${monitor.scene?.lookId ?? ''}`;

/**
 * The other app's choices newer than ours, per monitor (§5.5 steps 2 and 3):
 * its scene where FluidEQ's library plays it, nothing where it chose
 * nothing. A scene FluidEQ cannot play changes nothing, and `tried` keeps it
 * from being asked about again.
 */
export const adoptionPlan = (
  input: IPlanInput,
  theirs: readonly IDeskMonitor[],
  tried: Set<string>,
): IDeskPlan => {
  const shown = screensOf(input.displays);
  const screens = shown.map((display) => ({
    id: display.id,
    rect: rectOf(display),
  }));
  const { saved, cleared } = datedOn(input);
  const plan: IDeskPlan = new Map();
  const seen = new Set<number>();
  theirs.forEach((monitor) => {
    const match = matchRect(monitor.rect, screens);
    if (!match || seen.has(match.id)) {
      return;
    }
    seen.add(match.id);
    const ourDate = Math.max(
      saved.get(match.id)?.claimedAt ?? 0,
      cleared.get(match.id)?.claimedAt ?? 0,
    );
    const key = choiceKey(match.id, monitor);
    if (monitor.claimedAt <= ourDate || tried.has(key)) {
      return;
    }
    const { scene } = monitor;
    if (!scene) {
      plan.set(match.id, { kind: 'stop', date: dateOf(monitor) });
    } else if (
      scene.origin === 'server'
        ? input.playable(scene.lookId)
        : input.holdsLocal?.(scene.lookId) === true
    ) {
      plan.set(match.id, {
        kind: 'choice',
        choice: choiceOf(monitor, scene.lookId, saved.get(match.id)?.choice),
        date: dateOf(monitor),
      });
    } else {
      tried.add(key);
    }
  });
  return plan;
};

/**
 * Our saved choices newer than the other app's on the same monitor (engine
 * priority, §1 rule 1): what FluidEQ sends FluidWallpapers when it finds it
 * already playing and has played nothing itself, so the desk ends the same
 * whichever app started first. A monitor the other app chose for later, or
 * on the same date, keeps its scene; a monitor we stopped is left to it.
 */
export const ourNewerChoices = (
  input: IOurDeskInput,
  theirDesk: readonly IDeskMonitor[],
): { display: IOurDeskInput['displays'][number]; entry: ISavedScreen }[] => {
  const shown = screensOf(input.displays);
  const rects = shown.map(rectOf);
  const theirs = mergeDesk(rects, [], theirDesk);
  const { saved } = datedOn(input);
  return shown.flatMap((display, index) => {
    const entry = saved.get(display.id);
    const their = theirs.find((each) => sameRect(each.rect, rects[index]));
    return entry &&
      input.sceneOf(entry.choice.lookId) &&
      entry.claimedAt > (their?.claimedAt ?? 0)
      ? [{ display, entry }]
      : [];
  });
};
