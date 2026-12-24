/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type RefObject, useEffect, useRef } from 'react';
import type { TGraphCurve } from '../utils/graphViewSettings';
import { tellAmpTouch } from './ampTuning';

/**
 * The controls that tune the sound, each with the curve it moves: the
 * preamp's fader and dial (the output), the band faders (Your EQ) and the
 * Tone's dials. Not the tools under them, the tabs or the fader pages'
 * arrows, which change no level. The preamp's dial stands in the Tone's row,
 * so it is asked first.
 */
const TUNING: readonly (readonly [string, TGraphCurve])[] = [
  ['.player-bands > :is(.player-band, .amp-device-preamp)', 'total'],
  ['.player-tone .tone-knob:has(.player-tone__auto)', 'total'],
  ['.player-bands__faders', 'eq'],
  ['.player-tone', 'tone'],
];

/** Keys that move focus or leave, and change no value. */
const PASSING_KEYS = new Set([
  'Tab',
  'Shift',
  'Escape',
  'Control',
  'Alt',
  'Meta',
]);

/** The curve the control under `target` moves, or none for any other. */
const tunedCurve = (target: EventTarget | null): TGraphCurve | undefined =>
  target instanceof Element
    ? TUNING.find(([selector]) => target.closest(selector) !== null)?.[1]
    : undefined;

/**
 * Reports every touch of the amp's sound controls inside `body`
 * (`ampTuning.ts`): a press held and let go, and the wheel, a key or a typed
 * value as one step. The release is heard on the window, where a drag that
 * ended off the control still ends.
 */
const useAmpTouchReport = (body: RefObject<HTMLElement | null>) => {
  useEffect(() => {
    const element = body.current;
    if (!element) {
      return undefined;
    }
    let isHeld = false;
    const release = () => {
      if (isHeld) {
        isHeld = false;
        tellAmpTouch('release');
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      // The main button only: a right press opens a menu and moves nothing.
      const curve = tunedCurve(event.target);
      if (!(event.button > 0) && curve) {
        isHeld = true;
        tellAmpTouch('hold', curve);
      }
    };
    const onStep = (event: Event) => {
      const curve = tunedCurve(event.target);
      if (curve) {
        tellAmpTouch('nudge', curve);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (!PASSING_KEYS.has(event.key)) {
        onStep(event);
      }
    };
    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('wheel', onStep, { passive: true });
    element.addEventListener('keydown', onKeyDown);
    element.addEventListener('input', onStep);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('wheel', onStep);
      element.removeEventListener('keydown', onKeyDown);
      element.removeEventListener('input', onStep);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      release();
    };
  }, [body]);
};

/**
 * A preset put on or taken off is a change of the curves too (Ivan,
 * 2026-11-30: "also chancing the preset show the curve of the presets"): one
 * step, whichever control or song chose it, never at the first render.
 */
export const useAmpPresetReport = (presetId: string) => {
  const shownRef = useRef(presetId);
  useEffect(() => {
    if (shownRef.current !== presetId) {
      shownRef.current = presetId;
      tellAmpTouch('nudge', 'voicing');
    }
  }, [presetId]);
};

export default useAmpTouchReport;
