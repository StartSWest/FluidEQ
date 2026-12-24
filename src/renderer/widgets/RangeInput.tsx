/*
<AQUA: System-wide parametric audio equalizer interface>
Copyright (C) <2023>  <AQUA Dev Team>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  ChangeEvent,
  KeyboardEvent,
  PointerEvent,
  WheelEvent,
  CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import ArrowButton from './ArrowButton';
import WornCapLayers from '../store/WornCapLayers';
import '../styles/RangeInput.scss';
import '../styles/SliderCaps.scss';
import { clamp } from '../utils/utils';
import { getBandColor, type IBandColor } from '../utils/bandColors';
import { useRainbowStops } from '../utils/rainbowPalette';
import { DRAG_TRAVEL_PX } from './dialGesture';
import rangeKeyValue from './rangeKeyValue';

/** How close to 0 a drag has to come, in pixels of the track, to land on it. */
const ZERO_DETENT_PX = 4;

interface IRangeInputProps {
  name: string;
  /** What assistive tech calls it, and its arrows; `name` when omitted. */
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  isDisabled: boolean;
  isReadOnly?: boolean;
  incrementPrecision?: number;
  displayPrecision?: number;
  height: string;
  handleChange: (newValue: number) => Promise<void>;
  handleMouseUp: (newValue: number) => Promise<void>;
  handleDragStart?: () => void;
  onKeyboardSelect?: (event: KeyboardEvent<HTMLInputElement>) => void;
  colorProgress?: number;
  /** One colour for the whole slider instead of its place on the spectrum. */
  ink?: IBandColor;
  /**
   * Taken hold of wherever it is pressed, and moved from there: a press off
   * the handle never throws the value to the pointer, and a slot shorter than
   * a knob's travel is worked over the knob's, as every slide of a theme's
   * device is (`dialGesture.ts`). For the sliders a device draws
   * (`EqDeviceRow`), whose layout makes the groove as long as the drawn grip
   * travels.
   */
  isRolled?: boolean;
}

const RangeInput = ({
  name,
  ariaLabel = name,
  value,
  min,
  max,
  isDisabled,
  isReadOnly = false,
  incrementPrecision = 0,
  displayPrecision = 1,
  height,
  handleChange,
  handleMouseUp,
  handleDragStart,
  onKeyboardSelect,
  colorProgress = 0,
  ink,
  isRolled = false,
}: IRangeInputProps) => {
  // Store a copy of the last value so it isn't lost to the throttle
  const lastValue = useRef<number | undefined>(undefined);
  const isGestureActive = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const grooveRef = useRef<HTMLSpanElement>(null);
  // A rolled slider in the hand: where the pointer last was, and the value
  // under it, unrounded and past either end if the hand went past it, so the
  // handle meets the hand again on its way back.
  const grasp = useRef<{ at: number; value: number } | undefined>(undefined);
  const factor = useMemo(() => 10 ** displayPrecision, [displayPrecision]);

  // The thumb follows the pointer, not the store.
  //
  // `value` is the band's gain in the app state, and not every parent puts
  // each step there: some move the store only as fast as the engine takes a
  // write. Rendering the thumb from `value` alone moved it at that pace while
  // the pointer moved smoothly, which is the whole of what a drag felt like.
  // So during a gesture the input renders its own last position and the
  // store catches up underneath; the draft is dropped the moment the store
  // agrees with it, or once the gesture has ended and the store has moved at
  // all (which is how a rejected write's rollback still reaches the thumb).
  const [draft, setDraft] = useState<number | undefined>(undefined);
  const clearDraftOnNextValue = useRef(false);
  useEffect(() => {
    if (draft === undefined) {
      return;
    }
    if (Math.abs(value - draft) < 0.05 || clearDraftOnNextValue.current) {
      clearDraftOnNextValue.current = false;
      setDraft(undefined);
    }
  }, [value, draft]);

  // Quantise the value so the css variables driving the track fill have a
  // small range to work with, which avoids the repaint jitter from jat-82.
  // One decimal keeps the thumb visually on the real value; rounding to whole
  // units made the thumb disagree with the gain shown beneath it.
  const rangeValue = useMemo(
    () => Math.round((draft ?? value) * 10) / 10,
    [draft, value],
  );

  const increment = useMemo(
    () => 1 / 10 ** incrementPrecision,
    [incrementPrecision],
  );
  // Rainbow mode's palette, read here so a new one draws the band again.
  const rainbow = useRainbowStops();
  const rangeColor = useMemo(
    () => ink ?? getBandColor(colorProgress, rainbow),
    [colorProgress, ink, rainbow],
  );

  /** How far the hand goes for a rolled slider's whole range, in pixels. */
  const rolledTravel = () =>
    Math.max(
      grooveRef.current?.getBoundingClientRect().height ?? 0,
      DRAG_TRAVEL_PX,
    );

  // A drag lets go of 0 within a few pixels of it, as a fader's centre
  // detent does (Ivan, 2026-09-27: "make slider to snap at 0 db"). Only a
  // drag: an arrow key, the wheel or a typed value can still set 0.3 on
  // purpose. Measured in pixels of the track rather than in dB, so the catch
  // feels the same on a short track as on a tall one; the input is turned a
  // quarter, so the track's length is its box's height on screen.
  const snapToZero = (candidate: number) => {
    if (!isGestureActive.current || min >= 0 || max <= 0) {
      return candidate;
    }
    const travel = grasp.current
      ? rolledTravel()
      : (inputRef.current?.getBoundingClientRect().height ?? 0);
    if (travel <= 0) {
      return candidate;
    }
    const zone = (ZERO_DETENT_PX / travel) * (max - min);
    return Math.abs(candidate) <= zone ? 0 : candidate;
  };

  const moveTo = (candidate: number) => {
    const newValue: number = snapToZero(
      Math.round(clamp(candidate, min, max) * factor) / factor,
    );
    lastValue.current = newValue;
    setDraft(newValue);
    handleChange(newValue);
  };

  const onRangeInput = (e: ChangeEvent<HTMLInputElement>) => {
    // In the hand of a rolled slider the input's own drag says nothing: it
    // would put the handle under the pointer.
    if (isDisabled || isReadOnly || grasp.current) {
      return;
    }
    moveTo(parseFloat(e.target.value));
  };

  const onArrowInput = (isIncrement: boolean) => {
    if (isDisabled || isReadOnly) {
      return;
    }
    const offset = isIncrement ? increment : -increment;
    const newValue =
      Math.round(clamp(offset + value, min, max) * factor) / factor;
    handleChange(newValue);
  };

  const beginGesture = (event: PointerEvent<HTMLInputElement>) => {
    // A disabled input still hears a pointer go down, unlike a mouse, and a
    // rolled one is moved from here.
    if (isDisabled) {
      return;
    }
    if (isReadOnly) {
      event.preventDefault();
      inputRef.current?.focus({ preventScroll: true, focusVisible: false });
      return;
    }
    isGestureActive.current = true;
    handleDragStart?.();
    if (isRolled && event.button === 0) {
      // Kept from the input itself, focus and all. Without the keyboard's
      // ring: Chromium shows it on a focus moved by script, and every drag
      // drew it round the band.
      event.preventDefault();
      event.currentTarget.focus({ preventScroll: true, focusVisible: false });
      event.currentTarget.setPointerCapture(event.pointerId);
      grasp.current = { at: event.clientY, value: rangeValue };
    }
  };

  const rollGesture = (event: PointerEvent<HTMLInputElement>) => {
    const held = grasp.current;
    if (!held || event.clientY === held.at) {
      return;
    }
    held.value += ((held.at - event.clientY) / rolledTravel()) * (max - min);
    held.at = event.clientY;
    moveTo(held.value);
  };

  // Always report the end of a drag, even when the pointer went down and up
  // without moving. The caller uses this to release its drag lock, so
  // swallowing the event left the slider permanently out of sync with the
  // backend value. The ref also collapses the pointerup/mouseup pair that the
  // browser fires for a single mouse gesture into one callback.
  const endGesture = () => {
    if (!isGestureActive.current) {
      return;
    }
    isGestureActive.current = false;
    grasp.current = undefined;
    const finalValue = lastValue.current;
    lastValue.current = undefined;
    // The store's next move settles the thumb, whichever way it goes.
    clearDraftOnNextValue.current = true;
    handleMouseUp(finalValue === undefined ? value : finalValue);
  };

  // Keyboard and wheel changes never produce a pointer gesture, so flush the
  // pending value once the interaction settles.
  const commitPendingValue = () => {
    if (isGestureActive.current || lastValue.current === undefined) {
      return;
    }
    const finalValue = lastValue.current;
    lastValue.current = undefined;
    handleMouseUp(finalValue);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isDisabled) {
      return;
    }
    if (onKeyboardSelect && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      event.stopPropagation();
      onKeyboardSelect(event);
      return;
    }
    const candidate = rangeKeyValue(
      event.key,
      lastValue.current ?? draft ?? value,
      increment,
      min,
      max,
    );
    if (candidate === undefined) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (isReadOnly) {
      return;
    }
    // The native 0.01 step is for dragging. Keys use the visible arrows'
    // step, from the latest draft so a held key cannot outrun the store.
    const next = Math.round(clamp(candidate, min, max) * factor) / factor;
    lastValue.current = next;
    setDraft(next);
    handleChange(next);
  };

  const onWheel = (e: WheelEvent) => {
    if (isDisabled || isReadOnly) {
      return;
    }

    if (e.deltaY >= 0) {
      // scroll down
      onArrowInput(false);
    } else {
      // scroll up
      onArrowInput(true);
    }
  };

  return (
    <div
      className={`col center range${isDisabled || isReadOnly ? ' is-disabled' : ''}`}
      style={
        {
          '--slider-color': rangeColor.color,
          '--slider-color-muted': rangeColor.muted,
          '--slider-track': rangeColor.track,
          // Published as a *preference*: RangeInput.scss derives the real
          // --range-length from it, which lets layout stylesheets override the
          // track length per density or breakpoint without !important.
          '--range-length-prop': height,
        } as CSSProperties
      }
    >
      <ArrowButton
        name={ariaLabel}
        type="up"
        tabIndex={-1}
        handleChange={() => onArrowInput(true)}
        isDisabled={isDisabled || isReadOnly}
      />
      {/* The groove and its lit core are drawn behind the input rather than
          as its track: the core brightens with the band's own level
          (its opacity, written by `BandLevels`), and as an element of its own that is
          an opacity the compositor changes, where a track's background would
          be the slider repainted every time the music moved. The input keeps
          the fill and the handle, over them.

          The slider's figures are said here, on the rail, rather than on
          the input: the input's track is filled from them, and so is the
          cap beside it placed (`SliderCaps.scss`). */}
      <span
        className="range__rail"
        style={
          {
            '--min': min,
            '--max': max,
            '--val': rangeValue,
          } as CSSProperties
        }
      >
        <span ref={grooveRef} className="range__groove" aria-hidden="true" />
        <span className="range__glow" aria-hidden="true" />
        {/* The fill of a slider whose Store handle brings a rail of its own
            (`SliderCaps.scss`): under the input, never part of it. */}
        <span className="range__fill" aria-hidden="true" />
        <input
          ref={inputRef}
          type="range"
          min={min}
          max={max}
          value={rangeValue}
          step={0.01}
          name={name}
          aria-label={ariaLabel}
          aria-readonly={isReadOnly || undefined}
          onChange={onRangeInput}
          onMouseUp={endGesture}
          onPointerDown={beginGesture}
          onPointerMove={isRolled ? rollGesture : undefined}
          onPointerUp={endGesture}
          onPointerCancel={endGesture}
          onKeyDown={onKeyDown}
          onKeyUp={commitPendingValue}
          onBlur={commitPendingValue}
          onWheel={onWheel}
          disabled={isDisabled}
        />
        {/* A Store handle chosen in the menu's Controls, drawn over the
            handle, which keeps the grip and the keys (`SliderCaps.scss`).
            Not shown while the handle draws itself. */}
        <span className="range__cap" aria-hidden="true">
          <WornCapLayers />
        </span>
      </span>
      <ArrowButton
        name={ariaLabel}
        type="down"
        tabIndex={-1}
        handleChange={() => onArrowInput(false)}
        isDisabled={isDisabled || isReadOnly}
      />
    </div>
  );
};

export default RangeInput;
