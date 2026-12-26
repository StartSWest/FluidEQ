import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import { cycleGraphLookUnattended } from './graphStyle';
import { waitByAnimation, type IShowWait } from '../themeShow/showWait';

export const GRAPH_AUTO_CYCLE_INTERVALS = [0, 10, 20, 30, 60, 120] as const;
const STORAGE_KEY = 'fluideq-graph-auto-cycle-seconds';
/**
 * A fresh install cycles every two minutes until told otherwise: the forms
 * are the product's showpiece, and a new user who never opens the picker
 * should still see more than one of them. Off stays one click away, and
 * Reset settings leaves it off (`settingsReset.ts`).
 */
export const DEFAULT_GRAPH_AUTO_CYCLE = 120;

const isInterval = (seconds: number) =>
  GRAPH_AUTO_CYCLE_INTERVALS.some((value) => value === seconds);

export const readGraphAutoCycle = (): number => {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      return DEFAULT_GRAPH_AUTO_CYCLE;
    }
    const seconds = Number(stored);
    return isInterval(seconds) ? seconds : 0;
  } catch {
    return DEFAULT_GRAPH_AUTO_CYCLE;
  }
};

/**
 * The interval every control shows, one value for the window.
 *
 * The graph's toolbar and the player's visualizer both offer it, and the
 * graph's stays mounted, out of sight, while the window is the player: kept
 * in each control's own state, a change made in the player came back to the
 * full app as the old interval, still running.
 */
let shownSeconds: number | undefined;
const intervalListeners = new Set<() => void>();

const currentSeconds = () => {
  if (shownSeconds === undefined) {
    shownSeconds = readGraphAutoCycle();
  }
  return shownSeconds;
};

export const saveGraphAutoCycle = (seconds: number) => {
  shownSeconds = isInterval(seconds) ? seconds : 0;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(seconds));
  } catch {
    // The current session can still cycle when storage is unavailable.
  }
  intervalListeners.forEach((listener) => listener());
};

export const useGraphAutoCycleSeconds = () =>
  useSyncExternalStore(
    (listener) => {
      intervalListeners.add(listener);
      return () => {
        intervalListeners.delete(listener);
      };
    },
    currentSeconds,
    () => DEFAULT_GRAPH_AUTO_CYCLE,
  );

/**
 * How many things are holding the cycle: the graph's pickers while they are
 * open — the look explorer and the interval list, wherever either is mounted
 * — and a Plus scene until its first frame is drawn (`SceneCanvas`). Each
 * takes a hold while it applies, and the cycle reads the count.
 *
 * The scene's hold is what makes an interval a look's time on screen rather
 * than time since it was chosen: counted from the choice, a scene that took
 * seconds to load lost those seconds, and one slower than the interval was
 * passed over before it had drawn a frame (Ivan, 2026-09-25: "the next auto
 * starts when the scene is fully loaded").
 *
 * The cycle used to find the pickers by asking the document for
 * `.graph-look-menu, .graph-auto-cycle-menu` on every frame: 8.6-11 ms of
 * main-thread time per second in full screen at 1920x1080 and ~100 fps, more
 * than a whole drawn scene costs.
 */
let holds = 0;

/**
 * Told whenever a hold is taken or let go, or a cycle starts or stops: what
 * Auto prepares ahead (`scenePreload.ts`) waits for the look on screen to have
 * drawn and for nobody to be choosing.
 */
const cycleListeners = new Set<() => void>();
const tellCycleListeners = () =>
  cycleListeners.forEach((listener) => listener());

export const subscribeGraphAutoCycle = (listener: () => void) => {
  cycleListeners.add(listener);
  return () => {
    cycleListeners.delete(listener);
  };
};

/** Whether anything is holding the cycle right now. */
export const isGraphAutoCycleHeld = () => holds > 0;

/** While `isHeld`, every running cycle waits at the start of its interval. */
export const useHoldGraphAutoCycle = (isHeld: boolean) => {
  // Layout, not passive: the cycle runs on animation frames, and a passive
  // effect can land after one — a frame in which the list is on screen and
  // the look can still change underneath it.
  useLayoutEffect(() => {
    if (!isHeld) {
      return undefined;
    }
    holds += 1;
    tellCycleListeners();
    return () => {
      holds -= 1;
      tellCycleListeners();
    };
  }, [isHeld]);
};

/**
 * The cycles running, newest last; only the newest counts time.
 *
 * Two can be mounted at once — the graph's, kept out of sight while the
 * window is the player, and the player's own — and each counts to the same
 * interval from the same look change, so both reached it on the same frame
 * and the second step landed before either had seen the first: every other
 * look was skipped. The newest is the one on screen, because a surface that
 * is opened mounts its control after the one it covers.
 */
const runningCycles: symbol[] = [];

/** Whether Auto is on and counting somewhere in the window. */
export const isGraphAutoCycleRunning = () => runningCycles.length > 0;

/**
 * One visible interval per look, including after a manual selection or edit.
 *
 * The interval is waited for asleep (`waitByAnimation`). It was counted by
 * asking for every frame the display offers, two minutes of them by default:
 * on a 240 Hz screen, a window with nothing playing was woken 240 times a
 * second, all day, to add up the time until the next look.
 */
export const useGraphAutoCycle = (
  seconds: number,
  suspended: boolean,
  selectedLookId: string,
) => {
  useEffect(() => {
    if (seconds <= 0 || suspended) {
      return undefined;
    }
    const claim = Symbol('graph auto cycle');
    let wait: IShowWait | undefined;
    // A hidden window accrues no time, only the newest cycle counts, an open
    // picker must never have its selection changed underneath the person
    // choosing from it, and a scene still loading has not started its time
    // on screen. Each of them over, the look gets its whole interval.
    const isCounting = () =>
      !document.hidden &&
      runningCycles[runningCycles.length - 1] === claim &&
      holds === 0;
    const settle = () => {
      if (!isCounting()) {
        wait?.drop();
        wait = undefined;
        return;
      }
      wait ??= waitByAnimation(seconds * 1000, () => {
        // The next one waits already: a step that finds no other look to go
        // to leaves this one on, and nothing would ask again.
        wait = undefined;
        settle();
        // Nobody has pressed anything, so a scene somebody else made is
        // passed over: the app never starts a stranger's program while its
        // owner is not looking at the screen.
        cycleGraphLookUnattended(1);
      });
    };
    const shownAgain = () => {
      wait?.drop();
      wait = undefined;
      settle();
    };
    runningCycles.push(claim);
    cycleListeners.add(settle);
    document.addEventListener('visibilitychange', shownAgain);
    tellCycleListeners();
    return () => {
      wait?.drop();
      cycleListeners.delete(settle);
      document.removeEventListener('visibilitychange', shownAgain);
      runningCycles.splice(runningCycles.indexOf(claim), 1);
      tellCycleListeners();
    };
  }, [seconds, suspended, selectedLookId]);
};
