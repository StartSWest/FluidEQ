/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect } from 'react';
import type { TStagePlace } from '../../common/stagePlaces';
import { DeviceHand, useDeviceTrack } from '../device/deviceStage';
import { deviceDialOf } from '../device/deviceDial';
import StageLights from '../dsp/StageLights';
import { usePlacedDial } from '../dsp/stageLayout';
import useEngagement from '../utils/useEngagement';
import useHeldValue from '../utils/useHeldValue';
import Knob from '../widgets/Knob';
import '../styles/LabelledKnob.scss';

export interface ILabelledKnobProps {
  /**
   * Which dial of which DSP stage it is (`stagePlaces.ts`), so a worn skin's
   * arrangement can say where it stands and what draws it. None for a dial
   * that is on no stage's page.
   */
  place?: TStagePlace;
  /** The parameter's name. Shown under the dial and read out as its label. */
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /**
   * The caption under the number.
   *
   * Empty for a parameter that genuinely has none — a drive factor, a blend
   * ratio. Inventing a unit for the caption reads as a measurement the value
   * is not.
   */
  unit: string;
  /** Where Ctrl+click returns the dial to. Omit and the gesture does nothing. */
  defaultValue?: number;
  isDisabled?: boolean;
  /** Fires on every value as the dial turns, so the change is audible at once. */
  onChange: (next: number) => void;
  /**
   * Fires when the gesture ends — pointer released, key lifted.
   *
   * Separate from `onChange` because a knob reports a value per pixel of
   * travel, and whatever a caller does to persist a setting is almost always
   * too expensive to do a hundred times across one turn. Optional: a caller
   * with nothing to save can leave it out.
   */
  onCommit?: () => void;
  /**
   * Fires when the dial starts and stops being worked — hovered, dragged or
   * focused from the keyboard — for a page that shows what the dial does
   * while it is in hand (`useEngagement`).
   */
  onEngage?: (engaged: boolean) => void;
}

/**
 * A knob with its name under it, and the release callback the bare one lacks.
 *
 * `Knob` reports every value as it turns and has no notion of a gesture
 * ending, which is fine for the preamp — it writes to APO through a debounce
 * of its own — and not fine for anything that persists on release. Rather than
 * teach `Knob` about that, the commit rides on this wrapper: `pointerup`
 * bubbles from the dial and the knob captures the pointer, so it arrives even
 * when the drag ends outside the control, and `keyup` covers the arrow keys.
 */
const LabelledKnob = ({
  place,
  label,
  value: stored,
  min,
  max,
  step,
  unit,
  defaultValue,
  isDisabled = false,
  onChange: tell,
  onCommit,
  onEngage,
}: ILabelledKnobProps) => {
  const { value, change: onChange } = useHeldValue(stored, tell);
  const engagement = useEngagement(isDisabled ? undefined : onEngage);
  const { role, track, held, order, lights } = usePlacedDial(place);
  // On a theme's device the dial is laid where the device drew it, and along
  // the slot it drew there (`DeviceBoard.tsx`).
  const dial = deviceDialOf(place, {
    label,
    value,
    min,
    max,
    step,
    unit,
    isDisabled,
  });
  const slot = useDeviceTrack(dial?.id, min, max);
  const hold = () => {
    if (held && place !== undefined) {
      held.hold({
        place,
        label,
        value,
        min,
        max,
        step,
        unit,
        isDisabled,
        onChange,
        onCommit,
      });
    }
  };
  // What the wheel holds follows its dial as it turns, by whichever hand; the
  // first dial of the page is held until one is touched.
  useEffect(() => {
    const now = held?.get();
    if (held && (now === undefined || now.place === place)) {
      hold();
    }
  });
  return (
    <DeviceHand id={dial?.id} control={dial?.control}>
      {/* Not interactive itself — a layout box that happens to be where the
    // events surface — so no role and no tab stop. The knob inside is the
    // control and already has both. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div
        className="labelled-knob"
        data-place={place}
        data-role={role}
        data-group={order?.group}
        data-trim={order && order.trim >= 0 ? order.trim : undefined}
        onPointerDown={hold}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onPointerEnter={engagement.onPointerEnter}
        onPointerLeave={engagement.onPointerLeave}
        onFocus={(event) => {
          hold();
          engagement.onFocus?.(event);
        }}
        onBlur={engagement.onBlur}
      >
        <Knob
          name={label}
          value={value}
          min={min}
          max={max}
          step={step}
          unit={unit}
          defaultValue={defaultValue}
          isDisabled={isDisabled}
          track={slot.track ?? track}
          run={slot.run}
          sweep={slot.sweep}
          isRolled={slot.isRolled}
          handleChange={async (next: number) => onChange(next)}
        />
        <span className="labelled-knob__label">{label}</span>
        {lights && <StageLights group={lights} />}
      </div>
    </DeviceHand>
  );
};

export default LabelledKnob;
