/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  ChangeEvent,
  KeyboardEvent,
  PointerEvent,
  useRef,
  WheelEvent,
} from 'react';
import centredSweep from './centredSweep';
import { dialSweep, isProportionalRange, type IDialSweep } from './dialSweep';

/**
 * Vertical travel, in pixels, that sweeps a dial end to end.
 *
 * A range input maps its own width to the whole range, and these dials are
 * only about 64px across — so every pixel was worth a huge slice of Q and the
 * control was impossible to place. Driving it from a virtual travel distance
 * instead decouples precision from how big the knob is drawn, which is exactly
 * what a real knob does.
 */
export const DRAG_TRAVEL_PX = 280;
/**
 * Within this of where the value stands, a press takes hold of a track's
 * grip where it is; further off it brings the grip to the hand, as a press on
 * a fader's slot does.
 */
const GRIP_REACH_PX = 24;
/** Shift narrows each pixel for placing an exact value. */
export const FINE_DRAG_FACTOR = 4;
/** How many wheel notches a key turns the dial by, and which way. */
const KEY_NOTCHES: Partial<Record<string, number>> = {
  ArrowUp: 1,
  ArrowRight: 1,
  ArrowDown: -1,
  ArrowLeft: -1,
  PageUp: 10,
  PageDown: -10,
};

export interface IDialGesture {
  /** What the dial is called, for assistive tech. */
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  sensitivity: number;
  isDisabled: boolean;
  /** The caption under the number: `Q` for a width, `dB` for a level. */
  unit: string;
  /** Where Ctrl+click puts the dial back to; omitted disables the gesture. */
  defaultValue?: number;
  /**
   * The value that stands at the top of the sweep, where the range does not
   * put it there by itself (`centredSweep`).
   *
   * Only the side bar's preamp names one: it runs from -60 dB to +20 and rests
   * at 0, so each side of 0 gets half the sweep, the -60 side compressed, and
   * the lit arc grows from the top. Deliberately not `defaultValue`, which
   * eighty dials already pass and which means where Ctrl+click goes —
   * re-centring every one of them on it would redraw half the DSP page.
   */
  centre?: number;
  /** What Ctrl+click does where going home is not writing `defaultValue`. */
  onReset?: () => void;
  /**
   * The dial is drawn as a track (a fader, a rule: `KnobTrack`) and its
   * value is where the grip stands on it: the way the track runs from its
   * low end. The hand then moves the grip itself, pixel for pixel, over the
   * element that carries `data-track`.
   */
  along?: TTrackRun;
  /** The scale drawn under it, where that is not the range's own. */
  drawnSweep?: IDialSweep;
  /**
   * Taken hold of wherever the track is pressed, and followed from there: the
   * grip is never sent to the hand, and a track shorter than a knob's travel
   * is worked over the knob's. A wheel, and every slide of a theme's device
   * (`device/deviceStage.tsx`).
   */
  isRolled?: boolean;
  handleChange: (newValue: number) => Promise<void> | void;
}

export type TTrackRun = 'up' | 'right' | 'down' | 'left';

/** Where along its track the pointer is, 0 at the low end. */
const alongTrack = (event: PointerEvent<HTMLDivElement>, run: TTrackRun) => {
  const track =
    event.currentTarget.querySelector('[data-track]') ?? event.currentTarget;
  const box = track.getBoundingClientRect();
  const from = {
    up: box.bottom - event.clientY,
    down: event.clientY - box.top,
    right: event.clientX - box.left,
    left: box.right - event.clientX,
  }[run];
  const length = run === 'up' || run === 'down' ? box.height : box.width;
  return { at: length > 0 ? from / length : 0, length, from };
};

/**
 * Everything a dial does that is not drawing: how its range maps onto the
 * sweep, what its number reads, and the pointer, wheel and keyboard gestures.
 *
 * Apart from the drawing (`KnobView`) so that a stepped dial
 * (`steppedDialGesture`) can hand the same knob a different gesture, and the
 * knob cannot tell which it is being turned by.
 */
const useDialGesture = ({
  name,
  value,
  min,
  max,
  step,
  sensitivity,
  isDisabled,
  unit,
  defaultValue,
  centre,
  onReset,
  along,
  drawnSweep,
  isRolled = false,
  handleChange,
}: IDialGesture) => {
  const inputRef = useRef<HTMLInputElement>(null);
  // A dial's value can come back a render or a write after the key that
  // asked for it. Repeated keys accumulate against the last request until
  // it does, so a held key cannot outrun the store.
  const latestValue = useRef(value);
  const renderedValue = useRef(value);
  if (renderedValue.current !== value) {
    renderedValue.current = value;
    latestValue.current = value;
  }

  /**
   * How the sweep maps onto the range, decided by the range itself.
   *
   * Not a prop, because it is not a choice: a logarithmic sweep is only
   * defined for a range that stays above zero. Q is a ratio — 0.01 to 33.33 —
   * and mapped linearly it puts the entire musically useful part, roughly 0.5
   * to 3, inside 7% of the travel, so a few pixels threw the value across a
   * filter's whole character; on a log sweep that same part gets about a fifth
   * of the dial and every pixel is the same *proportional* change wherever you
   * are on it. A range that crosses zero has no ratio at all: the even sweep,
   * or — where the dial names the value at its top — one that stands that
   * value there and compresses the longer side (`centredSweep`).
   */
  const isProportional = isProportionalRange(min) && centre === undefined;
  const sweep =
    centre === undefined ? undefined : centredSweep(min, centre, max);
  const { toPosition, toValue } = drawnSweep ?? sweep ?? dialSweep(min, max);

  const position = toPosition(value);
  const clampedProgress = Math.min(100, Math.max(0, position * 100));

  /**
   * Where the filled arc GROWS FROM, decided by the range rather than by a
   * prop — the same reasoning as `isProportional` above, and read off the same
   * two numbers.
   *
   * What the predicate MEANS: a range that straddles zero symmetrically is one
   * where zero is the rest position rather than the floor, so turning the dial
   * down is a decision and not an absence. Grown from the low end, such a dial
   * sits half filled while it is doing nothing, which reads as a level — and a
   * dial whose rest position looks like a level is one nobody thinks to turn
   * down. Grown from the centre, its rest is empty and the notch points
   * straight up, which is what "doing nothing" looks like.
   *
   * Anything satisfying that gets the centre, including whatever is added
   * next; as this is written it catches two — Bass Punch's Attack and Sustain
   * (-1 to +1) and the EQ's band gain (-24 to +24 dB).
   *
   * A range that merely happens to include negatives is not this: the Master's
   * -24 to +6 dB trim, the Normalizer's -12 to -0.1 target and the Denoise
   * -6 to +12 makeup all have a low end that IS their floor.
   *
   * And a range can rest somewhere the two numbers cannot show: the side bar's
   * preamp used to be -20 to +20 and be caught by the test above, and now runs
   * to -60 dB while still resting at 0. It names that `centre`, which stands
   * at the top of its sweep, and the arc grows from there like a bipolar
   * dial's — the symptom otherwise is a dial lit while it is doing nothing,
   * which is the exact thing this predicate exists to prevent.
   */
  const isBipolar = min < 0 && max === -min;
  const restsInside = centre !== undefined || isBipolar;
  const readOffTheRange = isBipolar ? 50 : 0;
  const arcOrigin =
    centre === undefined
      ? readOffTheRange
      : Math.min(100, Math.max(0, toPosition(centre) * 100));
  const arcStart = Math.min(arcOrigin, clampedProgress);
  const arcLength = Math.abs(clampedProgress - arcOrigin);
  /**
   * A dial that rests inside its sweep draws nothing there; every other one
   * keeps what it had.
   *
   * The stroke has round caps, so a zero-length dash paints a dot. At the low
   * end of an amount that dot is the cap of an arc about to grow and has been
   * on screen for the life of this widget. At a rest position PART WAY ROUND —
   * the centre of a bipolar range, or a named `centre` — it would be
   * a mark saying "a little" on the one setting that means none, and the notch
   * pointing at it already says it better.
   */
  const showsArc = arcLength > 0 || !restsInside;
  /**
   * The marks round the dial (`KnobDial`): the two ends of its travel, and
   * where it rests when that is part way round — flat on a boost-or-cut,
   * unity on the preamp.
   */
  const detents =
    restsInside && arcOrigin > 0 && arcOrigin < 100
      ? [0, arcOrigin, 100]
      : [0, 100];
  /**
   * Decimals this dial can actually reach, read off its own step.
   *
   * Used both to round what is written and to decide what is drawn, so the
   * readout never promises a resolution the control does not have.
   */
  const precision = step < 1 ? Math.ceil(-Math.log10(step)) : 0;
  /**
   * As many digits as fit inside the dial, and no more.
   *
   * The face is about 40px across, which is roughly six characters of the
   * readout's type. `toFixed(1)` on everything overflowed it the moment a
   * value reached four digits — the EQ's Freq knob shipped reading "3778.0"
   * with the text running out past the metal.
   *
   * Kilohertz above 10k, whole numbers from 1,000 up, and decimals only where
   * the value is small enough for them to be worth reading AND the step can
   * land on them: a dial that moves in whole hertz drawing "630.0" spends one
   * of its six characters on a digit it can never set. Nothing here is
   * frequency-specific: a knob does not know what it is turning, only how
   * finely it turns.
   */
  const displayValue = (() => {
    const magnitude = Math.abs(value);
    if (magnitude >= 10_000) {
      return `${(value / 1_000).toFixed(1)}k`;
    }
    const decimals =
      magnitude >= 1_000 ? 0 : Math.min(magnitude < 1 ? 2 : 1, precision);
    const text = value.toFixed(decimals);
    // A value that rounds away to nothing must not keep its minus sign:
    // (-0.04).toFixed(1) is "-0.0", which on a bipolar dial reads as a cut
    // that is not there.
    return Number(text) === 0 ? (0).toFixed(decimals) : text;
  })();

  const updateValue = (nextValue: number) => {
    const rounded = Number(nextValue.toFixed(precision));
    const next = Math.min(max, Math.max(min, rounded));
    if (next !== latestValue.current) {
      latestValue.current = next;
      handleChange(next);
    }
  };

  const onInput = (event: ChangeEvent<HTMLInputElement>) => {
    updateValue(toValue(Number(event.currentTarget.value)));
  };

  /**
   * Where `notches` notches from `from` land (negative turns down), Shift
   * for a quarter of each.
   *
   * A proportional range notches by a ratio, ~4% (Shift ~1%), so it stays
   * usable at Q 0.3 and at Q 20 alike. A centred sweep notches along its
   * travel, as a drag does: an even step in decibels would jump the fine
   * side near 0 by the coarse side's stride. An even range gets an even
   * notch, a fiftieth of itself — multiplying would be meaningless there and,
   * at a value of zero, would be nothing at all. Every notch is at least one
   * step, or a turn near a range's far end, or on a dial that moves in whole
   * units, could round back onto where it started.
   */
  const notched = (from: number, notches: number, isFine: boolean) => {
    let next: number;
    if (isProportional) {
      next = from * (isFine ? 1.01 : 1.04) ** notches;
    } else if (sweep) {
      const along = sweep.toPosition(from) + notches / (isFine ? 200 : 50);
      next = sweep.toValue(Math.min(1, Math.max(0, along)));
    } else {
      next = from + (notches * (max - min)) / (isFine ? 200 : 50);
    }
    return from + Math.sign(notches) * Math.max(step, Math.abs(next - from));
  };

  /**
   * A key is a wheel notch of the dial's own, Page Up and Page Down ten.
   *
   * They used to move by `step`, which is the dial's resolution: a hertz on
   * the band's Frequency, a hundredth of a decibel on its Gain and on the
   * preamp, so an arrow did nothing anyone could hear and crossing an octave
   * took hundreds of presses. Not scaled by `sensitivity`, which is how far
   * a hand travels for a turn: a key has no travel. A key with Ctrl, Alt or
   * the Mac's Cmd held is left to whatever shortcut it belongs to.
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isDisabled || event.ctrlKey || event.altKey || event.metaKey) {
      return;
    }
    const notches = KEY_NOTCHES[event.key];
    let next: number | undefined;
    if (notches !== undefined) {
      next = notched(latestValue.current, notches, event.shiftKey);
    } else if (event.key === 'Home') {
      next = min;
    } else if (event.key === 'End') {
      next = max;
    }
    if (next === undefined) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    // The range stores sweep position; keys step the actual setting.
    updateValue(next);
  };

  const onWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (isDisabled) {
      return;
    }
    event.preventDefault();
    updateValue(
      notched(value, (event.deltaY < 0 ? 1 : -1) * sensitivity, event.shiftKey),
    );
  };

  // Drag up to open the filter out, down to narrow it, over a travel distance
  // that has nothing to do with the widget's own size.
  const drag = useRef<{ from: number; position: number } | null>(null);

  // The keyboard's from here on, and without its ring: a focus moved by script
  // shows it whoever moved it, and it stood round a dial under the mouse.
  const focusUnseen = () => inputRef.current?.focus({ focusVisible: false });

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isDisabled || event.button !== 0) {
      return;
    }
    /**
     * Ctrl+click puts the dial home — the gesture every DAW uses for it.
     *
     * Handled before the drag is armed, so a control-click that moves a pixel
     * cannot also drag the value away from the home it was just sent to.
     * `metaKey` because on a Mac keyboard that is the same finger.
     */
    if (
      (event.ctrlKey || event.metaKey) &&
      (onReset || defaultValue !== undefined)
    ) {
      if (onReset) {
        onReset();
      } else if (defaultValue !== undefined) {
        updateValue(defaultValue);
      }
      focusUnseen();
      event.preventDefault();
      return;
    }
    if (along) {
      const { at, length, from } = alongTrack(event, along);
      const isHeld =
        isRolled || Math.abs(at - position) * length <= GRIP_REACH_PX;
      drag.current = {
        from: isRolled ? from : at,
        position: isHeld ? position : at,
      };
      if (!isHeld) {
        updateValue(toValue(Math.min(1, Math.max(0, at))));
      }
    } else {
      drag.current = { from: event.clientY, position };
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    // Pointer drives the value, but the range input still owns focus so the
    // arrow keys keep working after a drag.
    focusUnseen();
    event.preventDefault();
  };

  /**
   * A double-click puts the dial home too, as Ctrl+click does (Ivan,
   * 2026-11-16: the band popover's dials, "reset on double-click"). The two
   * presses before it start and end a drag that moved nothing, so the value
   * is where it was until this lands.
   */
  const onDoubleClick = () => {
    if (isDisabled) {
      return;
    }
    if (onReset) {
      onReset();
    } else if (defaultValue !== undefined) {
      updateValue(defaultValue);
    }
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = drag.current;
    if (!gesture) {
      return;
    }
    const fine = event.shiftKey ? FINE_DRAG_FACTOR : 1;
    let turned: number;
    if (along && isRolled) {
      // Over its own seventy pixels a wheel gave a seventieth of the range a
      // pixel: no value could be placed, and a small move threw the level
      // (Ivan, 2026-12-23: "I need to have more mouse travel to tune").
      const { from, length } = alongTrack(event, along);
      turned =
        (from - gesture.from) / Math.max(length, DRAG_TRAVEL_PX / sensitivity);
    } else if (along) {
      turned = alongTrack(event, along).at - gesture.from;
    } else {
      turned = ((gesture.from - event.clientY) / DRAG_TRAVEL_PX) * sensitivity;
    }
    const next = gesture.position + turned / fine;
    updateValue(toValue(Math.min(1, Math.max(0, next))));
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) {
      return;
    }
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return {
    inputRef,
    /** Where the dial stands, 0 to 100, for the arc and the pointer. */
    clampedProgress,
    arcStart,
    arcLength,
    showsArc,
    detents,
    displayValue,
    /** A typed value, rounded and held to the range as a turn is. */
    typeValue: updateValue,
    /** On the box around the dial, which is what the hand lands on. */
    dialProps: {
      onWheel,
      onDoubleClick,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    },
    /**
     * The range input the dial is driven through, kept for focus and the
     * arrow keys: it carries a 0-1 position, not the value itself, so aria-*
     * keeps reporting the real one — "1.4 Q", "-8.9 dB" — rather than "0.57".
     */
    inputProps: {
      type: 'range' as const,
      name,
      'aria-label': name,
      'aria-valuemin': min,
      'aria-valuemax': max,
      'aria-valuenow': value,
      'aria-valuetext': `${displayValue} ${unit}`,
      min: 0,
      max: 1,
      // Fine sweep positions for pointer and assistive range input.
      step: 0.002,
      value: position,
      onChange: onInput,
      onKeyDown,
      disabled: isDisabled,
    },
  };
};

/** What a dial's gesture hands the dial that draws it (`KnobView`). */
export type TDialView = ReturnType<typeof useDialGesture>;

export default useDialGesture;
