/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { deviceFigure } from '../device/deviceDial';
import { DeviceHand, useDeviceTrack } from '../device/deviceStage';
import useHeldValue from '../utils/useHeldValue';
import Knob from '../widgets/Knob';

interface ISideBarDialProps {
  /** A theme's device's name for it. */
  id: string;
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** The word after the number. */
  unit: string;
  defaultValue: number;
  /** @see Knob */
  centre?: number;
  isDisabled: boolean;
  /** Turned or not, it is not heard: a theme's drawing dims it. */
  isUnheard?: boolean;
  handleChange: (next: number) => Promise<void>;
}

/**
 * A dial of the left column. On the column FluidEQ draws it is the `Knob` and
 * nothing else; on a theme's it is laid, unseen, where the theme drew it, and
 * runs along the slot drawn there.
 */
const SideBarDial = ({
  id,
  name,
  value: stored,
  min,
  max,
  step,
  unit,
  defaultValue,
  centre,
  isDisabled,
  isUnheard = false,
  handleChange,
}: ISideBarDialProps) => {
  const { value, change } = useHeldValue(stored, handleChange);
  const slot = useDeviceTrack(id, min, max);
  return (
    <DeviceHand
      id={id}
      control={{
        value,
        text: {
          label: name,
          // Both dials are decibels: the preamp's word after its number says
          // who set it, and the number is written the same whoever did.
          ...deviceFigure({ value, min, max, step, unit: 'dB' }),
          unit,
          min,
          max,
          off: isUnheard,
        },
      }}
    >
      <Knob
        name={name}
        value={value}
        min={min}
        max={max}
        step={step}
        unit={unit}
        defaultValue={defaultValue}
        centre={centre}
        isDisabled={isDisabled}
        track={slot.track}
        run={slot.run}
        sweep={slot.sweep}
        isRolled={slot.isRolled}
        handleChange={async (next: number) => change(next)}
      />
    </DeviceHand>
  );
};

export default SideBarDial;
