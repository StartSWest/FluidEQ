/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isHandDown, onHandLetGo } from './heldHand';
import { useLatestCall } from './utils';

/** The least time between two tellings of a page: the engine takes 25 a second. */
const LEAST_REST_MS = 33;

/** Frames let by until so much time has passed: the window's own time. */
export const letFramesBy = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    const from = performance.now();
    const look = () => {
      if (performance.now() - from < ms) {
        requestAnimationFrame(look);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(look);
  });

interface IHeldValue {
  /** What the control shows: the hand's while it is held, else the page's. */
  value: number;
  change: (next: number) => void;
}

/**
 * A value under the hand (Ivan, 2026-12-23, holding a slide of a device: "make
 * sure updates are realtime but performance and async ... properly throttled
 * and doesn't block the ui").
 *
 * A page takes 8 to 16 ms to be drawn for one value of a dial, and was drawn
 * at every move of the pointer, before the grip itself could move: two to four
 * frames gone each time at 240 a second. So while a control is held its value
 * lives here, where the control alone is drawn for it, at every move; the page
 * and the engine are told the newest one as soon as the last telling has been
 * drawn and the window has had three times as long for itself; and the value
 * the hand lets go of is told at once, before the control says it is done.
 *
 * A key, the wheel or a typed number is one step, and is told as it is made.
 */
const useHeldValue = (
  stored: number,
  tell: (next: number) => unknown,
): IHeldValue => {
  const [asked, setAsked] = useState<number>();
  /** Asked for by the hand that is still down. */
  const newest = useRef<number>(undefined);
  const told = useRef<number>(undefined);
  const latestTell = useRef(tell);
  latestTell.current = tell;

  const paced = useLatestCall(async (next: number) => {
    // The hand let go meanwhile, and what it held last is told already.
    if (next !== newest.current) {
      return;
    }
    told.current = next;
    const from = performance.now();
    let answer: unknown;
    // Drawn inside, or its cost would not be seen here.
    flushSync(() => {
      answer = latestTell.current(next);
    });
    const cost = performance.now() - from;
    await Promise.all([answer, letFramesBy(Math.max(LEAST_REST_MS, cost * 3))]);
  });

  useEffect(
    () =>
      onHandLetGo(() => {
        const last = newest.current;
        if (last === undefined) {
          return;
        }
        newest.current = undefined;
        const answer =
          told.current === last ? undefined : latestTell.current(last);
        // Until a page that answers later has it: its old value would show
        // for that long.
        const settle = async () => {
          try {
            await answer;
          } finally {
            if (newest.current === undefined) {
              setAsked(undefined);
            }
          }
        };
        settle();
      }),
    [],
  );

  const change = (next: number) => {
    if (!isHandDown()) {
      newest.current = undefined;
      setAsked(undefined);
      latestTell.current(next);
      return;
    }
    newest.current = next;
    setAsked(next);
    paced(next);
  };

  return { value: asked ?? stored, change };
};

export default useHeldValue;
