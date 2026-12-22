/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useEffect, useState, type RefObject } from 'react';
import { showLeft, showProgress, watchShowProgress } from './showPlayer';
import { waitByAnimation, type IShowWait } from './showWait';

/** The line under the key or the picture, moved a step at a time and never between. */
export const useShowLine = (line: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const draw = () => {
      if (line.current) {
        line.current.style.transform = `scaleX(${showProgress().toFixed(4)})`;
      }
    };
    draw();
    return watchShowProgress(draw);
  }, [line]);
};

/**
 * What is left of the wait, told again each second it changes, while the
 * panel that shows it is open and the show plays. An hour or more is written
 * in whole hours, so it is read a minute at a time.
 */
export const useShowLeft = (isRunning: boolean): number => {
  const [left, setLeft] = useState(showLeft);
  useEffect(() => {
    const read = () => setLeft(showLeft());
    read();
    const stop = watchShowProgress(read);
    let wait: IShowWait | undefined;
    const next = () => {
      const now = showLeft();
      setLeft(now);
      // To the next whole second, so 0:18 is not read late and skipped.
      const piece = now >= 3_600_000 ? 60_000 : now % 1000 || 1000;
      wait = waitByAnimation(piece, next);
    };
    if (isRunning) {
      next();
    }
    return () => {
      stop();
      wait?.drop();
    };
  }, [isRunning]);
  return left;
};
