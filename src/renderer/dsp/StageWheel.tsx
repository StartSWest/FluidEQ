/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  CSSProperties,
  PointerEvent,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { dialSweep } from '../widgets/dialSweep';
import type { IHeldDials } from './heldDial';

/** Pixels of travel from one end of the held dial's range to the other: about four times a dial's own, since the wheel is for the last hair. */
const WHEEL_TRAVEL_PX = 1100;
/** How far the wheel is seen to turn for a pixel of travel, in degrees. */
const DEGREES_PER_PX = 0.9;

interface IStageWheelProps {
  held: IHeldDials;
}

/**
 * The receiver's large wheel (`_dspPlanScale.scss`): it finely turns whatever
 * dial of the card was touched last, and says which. It is not a control of
 * its own but the same one held another way, so it is hidden from assistive
 * technology, which has every dial with its own name and keys.
 */
const StageWheel = ({ held }: IStageWheelProps) => {
  const dial = useSyncExternalStore(held.subscribe, held.get);
  const [turned, setTurned] = useState(-40);
  const drag = useRef<{ from: number; at: number } | null>(null);

  const along = (event: PointerEvent) => event.clientX - event.clientY;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const now = held.get();
    if (!now || now.isDisabled || event.button !== 0) {
      return;
    }
    drag.current = {
      from: along(event),
      at: dialSweep(now.min, now.max).toPosition(now.value),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = drag.current;
    const now = held.get();
    if (!gesture || !now) {
      return;
    }
    const moved = along(event) - gesture.from;
    gesture.from = along(event);
    gesture.at = Math.min(1, Math.max(0, gesture.at + moved / WHEEL_TRAVEL_PX));
    setTurned((angle) => angle + moved * DEGREES_PER_PX);
    const wanted = dialSweep(now.min, now.max).toValue(gesture.at);
    const next = Math.min(
      now.max,
      Math.max(now.min, Math.round(wanted / now.step) * now.step),
    );
    if (next !== now.value) {
      now.onChange(next);
    }
  };

  const letGo = () => {
    if (drag.current) {
      drag.current = null;
      held.get()?.onCommit?.();
    }
  };

  const decimals =
    dial && dial.step < 1 ? Math.ceil(-Math.log10(dial.step)) : 0;

  return (
    <div
      className={`stage-wheel${dial?.isDisabled ? ' is-off' : ''}`}
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <span className="stage-wheel__body">
        <span
          className="stage-wheel__dimple"
          style={{ '--wheel-turn': `${turned}deg` } as CSSProperties}
        />
      </span>
      {/* Both lines hold their height with nothing held, so the wheel never
          moves when the first dial is touched. */}
      <span className="stage-wheel__name">{dial?.label ?? '\u00a0'}</span>
      <span className="stage-wheel__value">
        {dial ? `${dial.value.toFixed(decimals)} ${dial.unit}` : '\u00a0'}
      </span>
    </div>
  );
};

export default StageWheel;
