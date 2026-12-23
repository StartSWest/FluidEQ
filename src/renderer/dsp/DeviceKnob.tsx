/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { deviceFigure } from '../device/deviceDial';
import { DeviceHand, useDeviceTrack } from '../device/deviceStage';
import useHeldValue from '../utils/useHeldValue';
import Knob from '../widgets/Knob';

interface IDeviceKnobProps {
  /** The device's name for it. */
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  defaultValue?: number;
  isDisabled?: boolean;
  onChange: (next: number) => void;
  onCommit: () => void;
}

/**
 * A dial only a theme's device has: the page sets the same value another way
 * (a field, a drag on its picture). The page's own dials are `LabelledKnob`s,
 * which find their place by the stage's names.
 */
const DeviceKnob = ({
  id,
  label,
  value: stored,
  min,
  max,
  step,
  unit,
  defaultValue,
  isDisabled = false,
  onChange,
  onCommit,
}: IDeviceKnobProps) => {
  const { value, change } = useHeldValue(stored, onChange);
  const slot = useDeviceTrack(id, min, max);
  return (
    <DeviceHand
      id={id}
      control={{
        value,
        text: {
          label,
          ...deviceFigure({ value, min, max, step, unit }),
          min,
          max,
          off: isDisabled,
        },
      }}
    >
      {/* Not a control itself: where the knob's gesture is seen to end, as
          in `LabelledKnob`. */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
      <div className="labelled-knob" onPointerUp={onCommit} onKeyUp={onCommit}>
        <Knob
          name={label}
          value={value}
          min={min}
          max={max}
          step={step}
          unit={unit}
          defaultValue={defaultValue}
          isDisabled={isDisabled}
          track={slot.track}
          run={slot.run}
          sweep={slot.sweep}
          isRolled={slot.isRolled}
          handleChange={async (next: number) => change(next)}
        />
      </div>
    </DeviceHand>
  );
};

export default DeviceKnob;
