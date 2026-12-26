/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISegmentedOption } from '../widgets/SegmentedControl';
import { DeviceHand, DeviceOnly, useDeviceControl } from './deviceStage';

interface IDeviceChoiceProps {
  /** The device's name for it. */
  id: string;
  name: string;
  value: string;
  options: readonly ISegmentedOption[];
  isDisabled?: boolean;
  onChange: (next: string) => void;
}

/**
 * A row of options (`SegmentedControl`) as a theme's device has it: each
 * option by itself, laid where the device drew it, since the row's one box
 * has no place there. Stands beside the row, which a device does not show.
 */
const DeviceChoice = ({
  id,
  name,
  value,
  options,
  isDisabled = false,
  onChange,
}: IDeviceChoiceProps) => {
  useDeviceControl(id, { value, text: { off: isDisabled } });
  return (
    <DeviceOnly>
      {options.map((option) => (
        <DeviceHand key={option.value} id={`${id}=${option.value}`}>
          <button
            type="button"
            aria-label={`${name}: ${option.label}`}
            aria-pressed={option.value === value}
            title={option.title}
            disabled={isDisabled}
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
  );
};

export default DeviceChoice;
