/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What the page can say about itself, for `measure.ts` to read: when the
 * window told main it had painted, how many times React changed the page, and
 * the longest pauses around something a person did.
 *
 * Counting only. Nothing here asks for a frame or writes to the page while a
 * state is being measured, so a window at rest stays at rest.
 */

interface ILongFrame {
  start: number;
  duration: number;
  blocking: number;
}

export interface ICostWatch {
  /** When `renderer-painted` was sent, in ms since the page was asked for. */
  readyAt?: number;
  commits: number;
  /**
   * Which components ran, and who asked for a frame, while asked to say so:
   * it costs what it counts.
   */
  isNaming: boolean;
  renders: Record<string, number>;
  frames: Record<string, number>;
  /** What went wrong in the page, as the window reports it to main's log. */
  errors: string[];
  /** Frames of 50 ms or more, and events whose next paint took 16 ms or more. */
  longFrames: ILongFrame[];
  events: { name: string; start: number; duration: number }[];
  /** Forgets the pauses so far. */
  arm: () => void;
  /** Watches the gaps between frames, from now until `stop`. */
  startFrames: () => void;
  /** The longest gap since `startFrames`, once `quiet` frames passed with no long task. */
  stopFrames: (
    quiet?: number,
  ) => Promise<{ frames: number; longestGapMs: number }>;
}

/** What this module reads of React's own record of a component. */
interface IFiber {
  type: unknown;
  flags: number;
  alternate: IFiber | null;
  child: IFiber | null;
  sibling: IFiber | null;
}

/** Set by React on a component whose code ran for this commit. */
const DID_RUN = 1;

/**
 * Who ran for a commit, by the first of its own source: a shipped script has
 * no names left in it, and the words in a component say which one it is.
 */
const countRenders = (watch: ICostWatch, next: IFiber) => {
  const { type, alternate } = next;
  if (!alternate) {
    return;
  }
  const run =
    typeof type === 'object' && type !== null && 'type' in type
      ? type.type
      : type;
  if (typeof run === 'function' && next.flags % 2 === DID_RUN) {
    const source = Function.prototype.toString.call(run).slice(0, 260);
    // eslint-disable-next-line no-param-reassign -- the count this module keeps
    watch.renders[source] = (watch.renders[source] ?? 0) + 1;
  }
  if (next.child !== alternate.child) {
    for (let { child } = next; child; child = child.sibling) {
      countRenders(watch, child);
    }
  }
};

/** React calls this hook on every commit, in production builds as well. */
const countCommits = (watch: ICostWatch) => {
  Object.assign(window, {
    __REACT_DEVTOOLS_GLOBAL_HOOK__: {
      supportsFiber: true,
      renderers: new Map(),
      inject: () => 1,
      onScheduleFiberRoot: () => undefined,
      onCommitFiberRoot: (_id: number, root: { current: IFiber }) => {
        // eslint-disable-next-line no-param-reassign -- the one count this module keeps
        watch.commits += 1;
        if (watch.isNaming) {
          countRenders(watch, root.current);
        }
      },
      onCommitFiberUnmount: () => undefined,
      onPostCommitFiberRoot: () => undefined,
      checkDCE: () => undefined,
    },
  });
};

/**
 * Who asks for the next frame, by the first of its own source: a loop that
 * goes on with nothing playing and nothing moving is found by its name here.
 */
const countFrames = (watch: ICostWatch) => {
  const ask = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    if (watch.isNaming) {
      const source = Function.prototype.toString.call(callback).slice(0, 260);
      // eslint-disable-next-line no-param-reassign -- the count this module keeps
      watch.frames[source] = (watch.frames[source] ?? 0) + 1;
    }
    return ask(callback);
  };
};

/**
 * One frame loop while something is being done, and none the rest of the time.
 * It is over once the page has gone some frames with no long task in them:
 * by the length of its frames a page drawn in software is never at rest. The
 * frames are a sixtieth of a second each, whatever the display's: twelve of a
 * 240 Hz one are 50 ms, and a page was read before it had arrived.
 */
const createFrameWatch = (): Pick<ICostWatch, 'startFrames' | 'stopFrames'> => {
  let hadLongTask = false;
  new PerformanceObserver(() => {
    hadLongTask = true;
  }).observe({ type: 'longtask' });
  let last: number | undefined;
  let calm = 0;
  let frames = 0;
  let longestGapMs = 0;
  let frame: number | undefined;
  let stop: { quietMs: number; resolve: () => void } | undefined;
  let since = 0;
  const next = (now: number) => {
    if (last !== undefined) {
      longestGapMs = Math.max(longestGapMs, now - last);
      calm = hadLongTask ? 0 : calm + now - last;
      hadLongTask = false;
    }
    last = now;
    frames += 1;
    // In software, with music, a page draws a few frames a second: a count
    // alone would wait minutes for what has long settled.
    if (stop && (calm >= stop.quietMs || now - since > 12_000)) {
      frame = undefined;
      stop.resolve();
      return;
    }
    frame = requestAnimationFrame(next);
  };
  return {
    startFrames: () => {
      last = undefined;
      calm = 0;
      frames = 0;
      longestGapMs = 0;
      stop = undefined;
      frame ??= requestAnimationFrame(next);
    },
    stopFrames: async (quiet = 12) => {
      calm = 0;
      since = performance.now();
      await new Promise<void>((resolve) => {
        stop = { quietMs: (quiet * 1000) / 60, resolve };
      });
      return { frames, longestGapMs };
    },
  };
};

const watchCost = () => {
  const watch: ICostWatch = {
    commits: 0,
    isNaming: false,
    renders: {},
    frames: {},
    errors: [],
    longFrames: [],
    events: [],
    arm: () => {
      watch.longFrames = [];
      watch.events = [];
    },
    ...createFrameWatch(),
  };
  Object.assign(window, { windowCost: watch });
  countCommits(watch);
  countFrames(watch);
  new PerformanceObserver((list) => {
    list.getEntries().forEach((entry) => {
      const { blockingDuration = 0 } = entry as PerformanceEntry & {
        blockingDuration?: number;
      };
      watch.longFrames.push({
        start: entry.startTime,
        duration: entry.duration,
        blocking: blockingDuration,
      });
    });
  }).observe({ type: 'long-animation-frame', buffered: true });
  new PerformanceObserver((list) => {
    list
      .getEntries()
      .forEach(({ name, startTime, duration }) =>
        watch.events.push({ name, start: startTime, duration }),
      );
  }).observe({
    type: 'event',
    durationThreshold: 16,
    buffered: true,
  } as PerformanceObserverInit);
};

export default watchCost;
