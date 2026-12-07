/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useRef, useState } from 'react';
import { useSmartEqRun } from '../../utils/smartEqRun';
import useIsAutoEqRunning from '../../utils/autoEqRunning';
import { isInsideAnchoredMenu } from '../../widgets/AnchoredMenu';
import { useNoticeClaim } from '../../utils/noticeTurn';
import { useAutoEqOpenRequest } from './autoEqOpen';

/**
 * Auto EQ's button on the EQ page: whether its panel is open, and whether
 * Smart correction is measuring. Moved out of the bands' hook with the button
 * that was Smart EQ's: nothing about the bands depends on it.
 */
const useAutoEqButton = () => {
  const { isRunning: isBalancing } = useSmartEqRun();
  const [isOpen, setIsOpen] = useState(false);
  const holder = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setIsOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }, []);
  /**
   * On, chosen, and not held up by a switch on the other side of the screen
   * (`useIsAutoEqRunning`): a lit button over a stopped loop is the app
   * claiming to be doing something it is not.
   */
  const isContinuousRunning = useIsAutoEqRunning();

  // Every notice waits while the panel is open (`noticeTurn.ts`): one came up
  // over its top and covered its Forget.
  useNoticeClaim('autoEqPanel', isOpen);

  // Opened from elsewhere: the Output panel's note about the old switch.
  useAutoEqOpenRequest(() => setIsOpen(true));

  // Closes on a press elsewhere and on Escape, like every other menu here.
  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }
    const onPointerDown = (event: MouseEvent) => {
      // The panel is portalled out of the card that clips, so it is asked
      // about apart from the trigger.
      if (
        !holder.current?.contains(event.target as Node) &&
        !isInsideAnchoredMenu(event.target)
      ) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, close]);

  return {
    isOpen,
    setIsOpen,
    holder,
    trigger,
    isBalancing,
    isContinuousRunning,
  };
};

export type TAutoEqButton = ReturnType<typeof useAutoEqButton>;

export default useAutoEqButton;
