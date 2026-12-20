/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useCallback, useMemo, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../../utils/bandReveal';
import useTourFrames, { type ITourClock } from '../useTourFrames';
import {
  pointRange,
  walkClock,
  type IWalkShot,
  type TWalkPoint,
} from './walkShots';

export interface IWalk {
  /** The moment on stage, counted from 0. */
  shot: number;
  /** Goes up each time a point begins again, for what is timed to it. */
  run: number;
  /** Goes to a point's first moment, and on from there. */
  go: (point: TWalkPoint) => void;
}

/**
 * A slide's walk: its moments one after another, round and round, on the
 * clock the slide is painted on. With the app's Animations off nothing moves
 * by itself: it stands on `still`, and a pressed point shows where that
 * point ends, which is the picture its words describe.
 */
export default function useWalk(
  shots: readonly IWalkShot[],
  still: number,
  /** Whether it stands, and its pace. */
  tourClock: ITourClock,
): IWalk {
  const { starts, total } = useMemo(() => walkClock(shots), [shots]);
  const [at, setAt] = useState(() => ({
    shot: prefersReducedMotion() ? still : 0,
    run: 0,
  }));
  const clock = useRef({ now: 0, origin: 0 });

  useTourFrames(
    (seconds) => {
      clock.current.now = seconds;
      const into = (seconds - clock.current.origin) % total;
      const shot = starts.filter((start) => start <= into).length - 1;
      setAt((before) => {
        if (before.shot === shot) {
          return before;
        }
        const isNewPoint = shots[before.shot].point !== shots[shot].point;
        return { shot, run: before.run + (isNewPoint ? 1 : 0) };
      });
    },
    { fps: 12, still: starts[still], clock: tourClock },
  );

  const go = useCallback(
    (point: TWalkPoint) => {
      const [first, last] = pointRange(shots, point);
      const shot = prefersReducedMotion() ? last : first;
      const { now } = clock.current;
      clock.current.origin = now - starts[shot];
      setAt((before) => ({ shot, run: before.run + 1 }));
    },
    [shots, starts],
  );

  return { ...at, go };
}
