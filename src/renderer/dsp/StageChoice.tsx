/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  DeviceHand,
  DeviceOnly,
  useDeviceControl,
} from '../device/deviceStage';
import SegmentedControl, {
  type ISegmentedOption,
} from '../widgets/SegmentedControl';

interface IStageChoiceProps {
  /** The device's name for it. */
  id: string;
  name: string;
  value: string;
  options: readonly ISegmentedOption[];
  onChange: (next: string) => void;
}

/**
 * A choice in a stage's bar: the app's own row of options, and on a theme's device
 * each option by itself, laid where the device drew it, since the row's one
 * box has no place there.
 */
const StageChoice = ({
  id,
  name,
  value,
  options,
  onChange,
}: IStageChoiceProps) => {
  useDeviceControl(id, { value });
  return (
    <div className="dsp-eq-preset">
      <span className="dsp-eq-preset-label">{name}</span>
      <SegmentedControl
        name={name}
        value={value}
        options={options}
        onChange={onChange}
      />
      <DeviceOnly>
        {options.map((option) => (
          <DeviceHand key={option.value} id={`${id}=${option.value}`}>
            <button
              type="button"
              aria-label={`${name}: ${option.label}`}
              aria-pressed={option.value === value}
              title={option.title}
              onClick={() => {
                // As the row's: what is chosen already is not a change.
                if (option.value !== value) {
                  onChange(option.value);
                }
              }}
            />
          </DeviceHand>
        ))}
      </DeviceOnly>
    </div>
  );
};

export default StageChoice;
