/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookPack } from '../../common/lookPack';
import { lookIsTheirs } from '../../common/lookStore';
import {
  NO_THEME,
  besideInShow,
  everyWithin,
  goesByCalendar,
  roundOver,
  showLeftMs,
  showWaitMs,
  type IShowItem,
  type TShowUnit,
} from '../../common/themeShow';
import { bothWindowsNow, restoreBothWindows } from '../dress/bothWindows';
import { wearOutfit } from '../dress/wearOutfit';
import { bringDrawings, isDrawnWhole } from '../store/lookDrawings';
import { bringLook, lookFetch, watchLookFetches } from '../store/lookFetch';
import {
  endRehearsal,
  isRehearsed,
  rehearseLook,
} from '../store/lookRehearsal';
import {
  defaultThemeId,
  isBundledLook,
  isLookStorePlusMember,
  isLookStoreSettled,
  listedLook,
  newerLooks,
  ownedLookPack,
  watchLookStore,
} from '../store/lookStoreState';
import {
  takeOffWindowTheme,
  watchWornTheme,
  wearWindowTheme,
  wornRackSkin,
  wornWindowTheme,
  type TThemeBy,
} from '../store/wornLooks';
import { wornInstrumentId } from '../store/wornInstruments';
import { getGraphLookId } from '../utils/graphStyle';
import { getKnobDesign } from '../utils/knobDesign';
import {
  THEME_SHOW_BACK_TRANSITION,
  THEME_SHOW_TRANSITION,
  fadeWindow,
} from '../utils/sceneTintStore';
import { wearOwnColoursNow } from '../utils/ownWindowNow';
import { getSliderHandle } from '../utils/sliderHandle';
import { getThemeShadeSide, setThemeShadeSide } from '../utils/theme';
import { restoreWindowTint, windowTintSnapshot } from '../utils/windowTint';
import {
  keepShowWait,
  setShowByHand,
  setShowPlay,
  themeShow,
  watchThemeShow,
} from './showStore';
import { waitByAnimation, type IShowWait, type TShowWaiter } from './showWait';
import {
  forgetWindowBefore,
  keepWindowBefore,
  windowBefore,
  type IWindowBefore,
} from './windowBefore';

/**
 * WHAT MAKES THE SHOW GO: it waits its owner's time, brings the next theme
 * and puts it on. One per window, started once (`ThemeShowKeeper`), in the
 * app and in the compact player alike.
 *
 * The wait is a stamp, `endsAt`, compared with the clock each time something
 * is heard: the end of a piece of the wait (`showWait.ts`), the window coming
 * back on screen, the launch. So a hidden window, a sleeping PC and a restart
 * are one case, and the show changes once when it is seen again, never several
 * times to catch up.
 *
 * It wears themes as their owner does (`wearWindowTheme`), so what a theme
 * brings, what the account may wear and what happens when it no longer may
 * are decided in the one place they always were.
 */

/** The wait is cut in this many pieces, one for each step of the key's line. */
const LINE_STEPS = 60;
/** No piece is shorter: ten seconds in sixty is as fine as the line can show. */
const SHORTEST_PIECE_MS = 160;
/**
 * The next theme is drawn out of sight from here on (`lookRehearsal.ts`): the
 * shortest wait there is, so a show that changes once a day does not keep two
 * themes drawn all day. The change waits for the drawing, never for this.
 */
const REHEARSED_FROM_MS = 10_000;

let waiter: TShowWaiter = waitByAnimation;
let wait: IShowWait | undefined;
/** When the wait under way ends; none while the show stands. */
let endsAt: number | undefined;
/** The theme on its way onto the window, until the cross-fade puts it on. */
let arriving: string | undefined;
/**
 * The theme whose file the show is waiting for, and which way it was going;
 * no way for one its owner pressed in the list.
 */
let awaited: { id: string; direction?: 1 | -1 } | undefined;
/** Themes whose file could not come, passed over until one is put on. */
const missing = new Set<string>();

const progressListeners = new Set<() => void>();
const tellProgress = () => progressListeners.forEach((listener) => listener());
/** Told as the wait goes on, a step of the line at a time. */
export const watchShowProgress = (listener: () => void): (() => void) => {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
};

/** What is left of the wait, running or paused. */
export const showLeft = (): number =>
  endsAt === undefined
    ? showLeftMs(themeShow(), Date.now())
    : Math.max(0, endsAt - Date.now());

/** How far the wait has gone, 0 to 1. */
export const showProgress = (): number =>
  awaited || arriving ? 1 : 1 - showLeft() / showWaitMs(themeShow());

/** The theme on the window, or on its way there. */
export const themeOnShow = (): string =>
  arriving ?? wornWindowTheme() ?? NO_THEME;

/**
 * Whether the show may put a theme on now. One the account does not have
 * stays in the show and waits (Plus not there yet, or ended).
 */
export const canShow = (id: string): boolean => {
  if (id === NO_THEME || isBundledLook(id)) {
    return true;
  }
  if (newerLooks().includes(id)) {
    return false;
  }
  const look = listedLook(id);
  return look
    ? lookIsTheirs(look, isLookStorePlusMember(), Date.now())
    : ownedLookPack(id) !== undefined;
};

export const playableInShow = (items: readonly IShowItem[]): string[] =>
  items.map(({ id }) => id).filter(canShow);

const candidates = () =>
  playableInShow(themeShow().items).filter((id) => !missing.has(id));

/** The theme the show goes to next, dealt for a shuffled show and kept so. */
const nextUp = (direction: 1 | -1): string | undefined => {
  const { shuffle, round } = themeShow();
  const ids = candidates();
  const current = themeOnShow();
  if (!shuffle || direction === -1) {
    return besideInShow(ids, current, direction);
  }
  if (!ids.some((id) => id !== current)) {
    return undefined;
  }
  const left = roundOver(round, ids, current, Math.random);
  if (left.join() !== round.join()) {
    setShowPlay({ round: left });
  }
  return left[0];
};

/** What the panel names as next; the order is read and never dealt here. */
export const nextOnShow = (): string | undefined => {
  const { shuffle, round } = themeShow();
  const ids = candidates();
  const current = themeOnShow();
  return shuffle
    ? round.find((id) => id !== current && ids.includes(id))
    : besideInShow(ids, current, 1);
};

/** The theme the wait under way ends in; all it is made of is brought meanwhile. */
let upNext: string | undefined;
const prepare = (id: string) => {
  upNext = id;
  const pack = ownedLookPack(id);
  if (pack && !isDrawnWhole(pack)) {
    bringDrawings(pack);
  } else if (!pack && id !== NO_THEME) {
    bringLook(id);
  }
};

/** Shortly before its turn it is drawn whole, out of sight. */
const rehearseNext = () => {
  const pack = upNext === undefined ? undefined : ownedLookPack(upNext);
  if (pack && isDrawnWhole(pack)) {
    rehearseLook(pack);
  }
};

const dropWait = () => {
  wait?.drop();
  wait = undefined;
};

/** The wait stops where it is, and where it is is kept. */
const hold = () => {
  dropWait();
  if (endsAt === undefined) {
    return;
  }
  const left = Math.max(0, endsAt - Date.now());
  endsAt = undefined;
  if (!goesByCalendar(themeShow().unit)) {
    keepShowWait({ leftMs: left });
  }
};

const standStill = () => {
  const leftMs = showLeft();
  hold();
  setShowPlay({ playing: false, leftMs, dueAt: undefined });
  tellProgress();
};

export const pauseShow = () => {
  standStill();
  endRehearsal();
};

/** Everything the window wears and its colours, as they stand. */
const windowNow = (): IWindowBefore => ({
  worn: {
    theme: wornWindowTheme(),
    rack: wornRackSkin(),
    graph: getGraphLookId(),
    wave: wornInstrumentId('wave'),
    meter: wornInstrumentId('meter'),
    slider: getSliderHandle(),
    knob: getKnobDesign(),
  },
  both: bothWindowsNow(),
  tint: windowTintSnapshot(),
});

/**
 * The window its owner left, back on: asked for in the panel, and by itself
 * when the show has nothing left to go between (Plus ended, its themes taken
 * out). A theme of theirs that is gone by then leaves the one FluidEQ opens
 * wearing, as losing it any other way does; one only out of reach, signed out
 * or with no answer from the Store, is kept to be asked for again.
 */
export const putWindowBack = () => {
  const mine = windowBefore();
  if (!mine) {
    return;
  }
  // One of the show's still on its way does not go on over it.
  arriving = undefined;
  awaited = undefined;
  const pack = mine.worn.theme && ownedLookPack(mine.worn.theme);
  if (pack && isDrawnWhole(pack) && !isRehearsed(pack)) {
    rehearseLook(pack).then(() => giveBack(mine));
  } else {
    giveBack(mine);
  }
};

const giveBack = (mine: IWindowBefore) => {
  const { worn, both, tint } = mine;
  fadeWindow(() => {
    // Dressed by hand, or given back, while the old window was captured.
    if (windowBefore() !== mine) {
      return;
    }
    if (worn.theme !== undefined && !ownedLookPack(worn.theme)) {
      wearWindowTheme(defaultThemeId(), 'show');
      if (!isLookStoreSettled()) {
        return;
      }
    } else {
      if (worn.theme === undefined) {
        takeOffWindowTheme('show');
      }
      wearOutfit(worn, true, 'show');
      setThemeShadeSide(getThemeShadeSide(), {
        alongside: () => {
          restoreBothWindows(both);
          restoreWindowTint(tint);
          wearOwnColoursNow();
        },
      });
    }
    forgetWindowBefore();
  }, THEME_SHOW_BACK_TRANSITION);
};

/** Nothing left to go between: the show stands, and the window is its owner's again. */
const endShow = () => {
  pauseShow();
  putWindowBack();
};

/** All it draws with is here, and all of it in sight is drawn. */
const getReady = async (pack: ILookPack): Promise<boolean> => {
  if (!isDrawnWhole(pack) && !(await bringDrawings(pack))) {
    return false;
  }
  await rehearseLook(pack);
  return true;
};

/** Puts this theme on, once its file is here. */
const putOn = (id: string, direction?: 1 | -1) => {
  const pack = id === NO_THEME ? undefined : ownedLookPack(id);
  if (id !== NO_THEME && pack === undefined) {
    awaited = { id, direction };
    tellProgress();
    bringLook(id);
    return;
  }
  if (pack && !(isDrawnWhole(pack) && isRehearsed(pack))) {
    // Its file is here, and not yet all it draws with, or not drawn: the
    // window stays as it is, and goes on moving, until it is.
    awaited = { id, direction };
    tellProgress();
    getReady(pack).then((isReady) => {
      if (awaited?.id !== id) {
        return undefined;
      }
      if (isReady) {
        dress(id, direction);
      } else {
        passOver();
      }
      return undefined;
    });
    return;
  }
  dress(id, direction);
};

/** Whether the window goes back to a theme: a step back, or one above in the list. */
const isGoingBack = (id: string, direction: 1 | -1 | undefined): boolean => {
  const placeOf = (one: string) =>
    themeShow().items.findIndex((item) => item.id === one);
  return direction === undefined
    ? placeOf(id) < placeOf(themeOnShow())
    : direction === -1;
};

const dress = (id: string, direction: 1 | -1 | undefined) => {
  const slide = isGoingBack(id, direction)
    ? THEME_SHOW_BACK_TRANSITION
    : THEME_SHOW_TRANSITION;
  awaited = undefined;
  arriving = id;
  setShowPlay({ leftMs: undefined, dueAt: undefined });
  setShowByHand(undefined);
  tellProgress();
  fadeWindow(() => {
    // Another theme was put on by hand while the old window was captured.
    if (arriving !== id) {
      return;
    }
    keepWindowBefore(windowNow());
    if (id === NO_THEME) {
      takeOffWindowTheme('show');
    } else {
      wearWindowTheme(id, 'show');
    }
    arriving = undefined;
    missing.clear();
    start();
  }, slide);
};

const turn = (direction: 1 | -1) => {
  dropWait();
  endsAt = undefined;
  const id = nextUp(direction);
  if (id === undefined) {
    const isOnlyLate = missing.size > 0;
    missing.clear();
    if (themeShow().playing) {
      if (isOnlyLate) {
        // Theirs, and a file that would not come this time: asked for again
        // over another wait. One moment without a network ended the show.
        setShowPlay({ leftMs: undefined, dueAt: undefined });
        start();
      } else {
        endShow();
      }
    }
    return;
  }
  putOn(id, direction);
};

/** One piece of the wait has ended: the stamp says whether it was the last. */
const goOn = () => {
  wait = undefined;
  if (endsAt === undefined) {
    return;
  }
  const now = Date.now();
  // A clock set back meanwhile is a whole wait at most, never the hours it lost.
  endsAt = Math.min(endsAt, now + showWaitMs(themeShow()));
  const left = endsAt - now;
  if (left <= 0) {
    turn(1);
    return;
  }
  tellProgress();
  const piece = Math.max(
    SHORTEST_PIECE_MS,
    showWaitMs(themeShow()) / LINE_STEPS,
  );
  const untilRehearsal = left - REHEARSED_FROM_MS;
  if (untilRehearsal <= 0) {
    rehearseNext();
  }
  wait = waiter(
    Math.min(left, piece, untilRehearsal > 0 ? untilRehearsal : left),
    goOn,
  );
};

/** The wait from where it stands: at play, after a change, back on screen. */
function start() {
  dropWait();
  endsAt = undefined;
  const show = themeShow();
  if (!show.playing || document.hidden || arriving || awaited) {
    tellProgress();
    return;
  }
  const next = nextUp(1);
  if (next === undefined) {
    // Nothing to change to. While the account's looks are not known that is
    // not known either, and the Store's word starts this again.
    if (isLookStoreSettled()) {
      endShow();
    }
    return;
  }
  const now = Date.now();
  endsAt = now + showLeftMs(show, now);
  if (goesByCalendar(show.unit) && show.dueAt === undefined) {
    keepShowWait({ dueAt: endsAt, leftMs: undefined });
  }
  prepare(next);
  goOn();
}

/** The same show, changed under its wait: what was waited already counts. */
const startAgain = () => {
  hold();
  start();
};

const startWhole = () => {
  hold();
  setShowPlay({ leftMs: undefined, dueAt: undefined });
  start();
};

export const playShow = () => {
  setShowByHand(undefined);
  setShowPlay({ playing: true });
  if (candidates().includes(themeOnShow())) {
    start();
  } else {
    // The window wears none of them: the show begins with its first.
    turn(1);
  }
};

/** The theme before or after, now; a paused show stays paused. */
export const stepShow = (direction: 1 | -1) => {
  if (!arriving) {
    turn(direction);
  }
};

/**
 * The theme its owner pressed in the list, now: the show goes on from it with
 * a whole wait, and a paused one stays paused, as a step does.
 */
export const jumpInShow = (id: string) => {
  if (id === themeOnShow() || !canShow(id)) {
    return;
  }
  dropWait();
  endsAt = undefined;
  missing.delete(id);
  putOn(id);
};

export const setShowEvery = (every: number, unit: TShowUnit) => {
  setShowPlay({ every: everyWithin(every, unit), unit });
  startWhole();
};

export const setShowShuffle = (shuffle: boolean) => {
  setShowPlay({ shuffle, round: [] });
  startAgain();
};

/**
 * What the Store has just done to the window: answered once it has finished
 * (`onStore`). It takes a lost theme off and then puts another on, and a
 * window given back between the two was written over by the second.
 */
let byStore: 'lost' | 'changed' | undefined;

/** A theme put on or taken off by anybody but the show. */
const onWorn = (by: TThemeBy) => {
  if (by === 'show') {
    return;
  }
  arriving = undefined;
  awaited = undefined;
  if (by === 'store') {
    byStore = wornWindowTheme() === undefined ? 'lost' : (byStore ?? 'changed');
    return;
  }
  // This is the window they want now.
  forgetWindowBefore();
  if (!themeShow().playing) {
    setShowByHand(undefined);
    return;
  }
  // Its owner wanted this one, in the show or not, and the show stands aside
  // for it (Ivan, 2026-12-22: a theme chosen in the Store was taken off again at
  // the next change). Played again, it goes on from it with a whole wait, and
  // one that is not in the show is offered a place in it. What is drawn ahead
  // may be the very look they chose, still on its way on: it is let go once
  // that look is (`wearWindowTheme`).
  standStill();
  setShowPlay({ leftMs: undefined });
  setShowByHand(
    candidates().includes(themeOnShow()) ? undefined : themeOnShow(),
  );
};

const onStore = () => {
  const done = byStore;
  byStore = undefined;
  if (done !== undefined) {
    if (themeShow().playing) {
      startWhole();
    } else if (done === 'lost') {
      // Paused on a theme that is gone: nothing of the show is left on.
      putWindowBack();
    }
    return;
  }
  if (awaited && ownedLookPack(awaited.id)) {
    const { id, direction } = awaited;
    awaited = undefined;
    if (direction === undefined) {
      putOn(id);
    } else {
      turn(direction);
    }
  } else if (themeShow().playing && !awaited && !arriving) {
    startAgain();
  }
};

/** The theme the show waits for could not come. */
function passOver() {
  if (!awaited) {
    return;
  }
  const { id, direction } = awaited;
  awaited = undefined;
  missing.add(id);
  if (direction === undefined) {
    // Nobody asked for another in its place: the window stays as it is.
    start();
  } else {
    turn(direction);
  }
}

const onFetch = () => {
  if (awaited && lookFetch(awaited.id)?.state === 'failed') {
    passOver();
  }
};

/** The themes in the show as last heard: put in, taken out or moved. */
let heard = themeShow().items;
const onList = () => {
  const { items } = themeShow();
  if (items === heard) {
    return;
  }
  heard = items;
  // The one whose file it was waiting for: it goes on without it.
  if (awaited && !items.some(({ id }) => id === awaited?.id)) {
    awaited = undefined;
  }
  startAgain();
};

const onSeen = () => {
  if (document.hidden) {
    hold();
    endRehearsal();
  } else {
    start();
  }
};

/** Starts the window's show, and stops it when the window goes. */
export const startThemeShow = (
  through: TShowWaiter = waitByAnimation,
): (() => void) => {
  waiter = through;
  heard = themeShow().items;
  const stops = [
    watchWornTheme(onWorn),
    watchLookStore(onStore),
    watchLookFetches(onFetch),
    watchThemeShow(onList),
  ];
  document.addEventListener('visibilitychange', onSeen);
  window.addEventListener('pagehide', hold);
  start();
  return () => {
    hold();
    endRehearsal();
    upNext = undefined;
    arriving = undefined;
    awaited = undefined;
    stops.forEach((stop) => stop());
    document.removeEventListener('visibilitychange', onSeen);
    window.removeEventListener('pagehide', hold);
  };
};
