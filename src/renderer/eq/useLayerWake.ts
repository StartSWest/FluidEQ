/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  type KeyboardEvent,
  type SyntheticEvent,
  useCallback,
  useRef,
} from 'react';
import type { ErrorDescription } from 'common/errors';
import type { TApoFeature } from 'common/constants';
import { setLayerBypass } from '../utils/equalizerApi';
import { useFluidEqLayers } from '../utils/FluidEqContext';

// Keys that move focus through a switched-off layer's controls rather than
// edit one: they pass, so the keyboard can still leave the controls.
const PASSING_KEYS = new Set(['Tab', 'Shift', 'Escape']);

/**
 * A layer's controls while the layer is switched off in the curves menu: drawn
 * quiet, and the first press, key or wheel on them switches the layer back on
 * instead of moving a control (Ivan, 2026-12-02: "disable the tone controls
 * like in EQ, if user clicks it enables it, same on EQ"). Moving a dial of a
 * layer nobody hears is an edit that changes nothing audible, which is the
 * confusion this answers; the press is spent on switching it on so the dial
 * does not jump under a pointer that only meant to wake it.
 *
 * `wake` is also what an edit that reaches the layer some other way calls, so
 * a change is always one that is heard. One request at a time: a drag's
 * every step asks, and only the first is sent.
 */
const useLayerWake = (feature: TApoFeature) => {
  const { bypassed, refreshState, setGlobalError } = useFluidEqLayers();
  const isOff = bypassed.includes(feature);
  const waking = useRef(false);

  const wake = useCallback(() => {
    if (!isOff || waking.current) {
      return;
    }
    waking.current = true;
    setLayerBypass(feature, false)
      .then(() => refreshState())
      .catch((error) => setGlobalError(error as ErrorDescription))
      .finally(() => {
        waking.current = false;
      });
  }, [feature, isOff, refreshState, setGlobalError]);

  // Stopped in the capture phase, before any control under it hears it.
  const spend = (event: SyntheticEvent) => {
    event.preventDefault();
    event.stopPropagation();
    wake();
  };

  // For the element around the layer's controls; nothing while it is on.
  return {
    isOff,
    wake,
    onPointerDownCapture: isOff ? spend : undefined,
    // React listens to the wheel passively, where a preventDefault is
    // refused: stopped, not prevented, so the page still scrolls.
    onWheelCapture: isOff
      ? (event: SyntheticEvent) => {
          event.stopPropagation();
          wake();
        }
      : undefined,
    onKeyDownCapture: isOff
      ? (event: KeyboardEvent) => {
          if (!PASSING_KEYS.has(event.key)) {
            spend(event);
          }
        }
      : undefined,
  };
};

export default useLayerWake;
