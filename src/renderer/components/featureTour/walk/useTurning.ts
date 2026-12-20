/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, useState } from 'react';
import { prefersReducedMotion } from '../../../utils/bandReveal';
import useTourFrames from '../useTourFrames';

/** How long a dial takes to turn, in the drawing's own seconds. */
const TURN_SECONDS = 1.4;

/** Eased in and out, as a hand turns a dial: slow to start, slow to stop. */
const ease = (part: number) => part * part * (3 - 2 * part);

/**
 * How far a control a walk's moment names has turned, 0 to 1: 0 until
 * `isTurning` comes on, then up to 1 over a second and a half of the slide's
 * clock, and 1 from then on. A step that says "turn it" shows the dial going
 * round while its line is on it, never a dial already set when the light
 * arrives (2026-12-16: "no dials and no Saturation knob turning appear").
 *
 * On the slide's own clock (`useTourFrames`), so a paused slide holds the
 * dial where it was; with the app's Animations off it stands turned.
 */
export default function useTurning(isTurning: boolean): number {
  const [turned, setTurned] = useState(() =>
    isTurning && prefersReducedMotion() ? 1 : 0,
  );
  /** The clock's seconds when the turn began, while it runs. */
  const began = useRef<number | undefined>(undefined);
  useTourFrames(
    (seconds) => {
      if (!isTurning) {
        began.current = undefined;
        setTurned(0);
        return;
      }
      began.current ??= seconds;
      const part = Math.min(1, (seconds - began.current) / TURN_SECONDS);
      setTurned(ease(part));
    },
    { still: TURN_SECONDS },
  );
  return isTurning && prefersReducedMotion() ? 1 : turned;
}
