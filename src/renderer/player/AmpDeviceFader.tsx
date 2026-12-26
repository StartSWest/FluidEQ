/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type PointerEvent, useRef } from 'react';
import type { IDeviceText } from '../device/devicePiece';
import { DeviceHand } from '../device/deviceStage';
import { DRAG_TRAVEL_PX, FINE_DRAG_FACTOR } from '../widgets/dialGesture';
import faderTravel, { type IFaderRange } from './faderTravel';

/** How close to flat a drag has to come, in pixels of the hand, to land on it. */
const FLAT_DETENT_PX = 4;

interface IAmpDeviceFaderProps extends IFaderRange {
  /** The device's name for it: `band.4.gain`. */
  id: string;
  ariaLabel: string;
  value: number;
  /** What the drawing is told, where that is not the value itself. */
  drawn?: number;
  text?: IDeviceText;
  title?: string;
  isDisabled: boolean;
  onHold: (isHeld: boolean) => void;
  onChange: (value: number) => void;
}

/**
 * One of the amp's faders over a theme's drawing of it: `PlayerFader`'s own
 * range input, unseen, with its keys, its level for a screen reader and its
 * Ctrl+click back to flat.
 *
 * Only its drag is another one. It is taken hold of wherever it is pressed and
 * moved from there, over a knob's travel, as every slide of a theme's device
 * is (`dialGesture.ts`): the amp's row is lower than any, and a press on the
 * slot would throw the sound by ten decibels. Shift slows it, for the tenth of
 * a decibel the drawing has no step arrows for.
 */
const AmpDeviceFader = ({
  id,
  ariaLabel,
  value,
  drawn = value,
  text,
  title,
  isDisabled,
  onHold,
  onChange,
  ...range
}: IAmpDeviceFaderProps) => {
  const { min, max, zero } = range;
  const { toPosition, toStep, positionStep } = faderTravel(range);
  // Where the pointer last was and the position under it, past either end if
  // the hand went past it, so the grip meets the hand again on its way back.
  const grasp = useRef<{ at: number; position: number } | undefined>(undefined);

  const onPointerDown = (event: PointerEvent<HTMLInputElement>) => {
    // A disabled input still hears a pointer go down, unlike a mouse.
    if (event.button !== 0 || isDisabled) {
      return;
    }
    // Kept from the input itself, its focus as well: given without the
    // keyboard's ring, which Chromium shows on a focus moved by script.
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true, focusVisible: false });
    if (event.ctrlKey || event.metaKey) {
      onChange(zero);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    grasp.current = { at: event.clientY, position: toPosition(value) };
    onHold(true);
  };

  const onPointerMove = (event: PointerEvent<HTMLInputElement>) => {
    const held = grasp.current;
    if (!held || event.clientY === held.at) {
      return;
    }
    const fine = event.shiftKey ? FINE_DRAG_FACTOR : 1;
    held.position += (held.at - event.clientY) / (DRAG_TRAVEL_PX * fine);
    held.at = event.clientY;
    const fromFlat = Math.abs(held.position - toPosition(zero));
    onChange(
      fromFlat * DRAG_TRAVEL_PX <= FLAT_DETENT_PX
        ? zero
        : toStep(held.position),
    );
  };

  const letGo = () => {
    grasp.current = undefined;
    onHold(false);
  };

  return (
    <DeviceHand id={id} control={{ value: drawn, text }}>
      <input
        type="range"
        className="amp-device-fader"
        aria-label={ariaLabel}
        // The input moves a position; assistive tech still hears the level.
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value > 0 ? '+' : ''}${value.toFixed(1)} dB`}
        title={title}
        min={0}
        max={1}
        step={positionStep}
        value={toPosition(value)}
        disabled={isDisabled}
        onChange={(event) => {
          // In the hand the input's own drag says nothing: it would put the
          // grip under the pointer.
          if (!grasp.current) {
            onChange(toStep(Number(event.target.value)));
          }
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onFocus={() => onHold(true)}
        onBlur={() => onHold(false)}
      />
    </DeviceHand>
  );
};

export default AmpDeviceFader;
