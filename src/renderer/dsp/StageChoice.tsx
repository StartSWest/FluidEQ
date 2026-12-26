/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import DeviceChoice from '../device/DeviceChoice';
import SegmentedControl, {
  type ISegmentedOption,
} from '../widgets/SegmentedControl';

interface IStageChoiceProps {
  /** The device's name for it. */
  id: string;
  name: string;
  value: string;
  options: readonly ISegmentedOption[];
  isDisabled?: boolean;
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
  isDisabled = false,
  onChange,
}: IStageChoiceProps) => (
  <div className="dsp-eq-preset">
    <span className="dsp-eq-preset-label">{name}</span>
    <SegmentedControl
      name={name}
      value={value}
      options={options}
      isDisabled={isDisabled}
      onChange={onChange}
    />
    <DeviceChoice
      id={id}
      name={name}
      value={value}
      options={options}
      isDisabled={isDisabled}
      onChange={onChange}
    />
  </div>
);

export default StageChoice;
