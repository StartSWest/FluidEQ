/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { DeviceHand } from '../../device/deviceStage';
import { seenInks, useSeenPlace } from './seenPlace';
import '../../styles/HeadsetDevice.scss';

interface ISeenFieldProps {
  /** What it searches, said while it is empty. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** A device may keep a shorter field for one of the two lists. */
  own?: string;
}

/** The search field of a theme's device: the app's, seen where it was drawn. */
const SeenField = ({ label, value, onChange, own }: ISeenFieldProps) => {
  const ownPlace = useSeenPlace(own ?? 'search');
  const common = useSeenPlace('search');
  const place = ownPlace ?? common;
  if (!place) {
    return undefined;
  }
  return (
    <DeviceHand id={ownPlace && own ? own : 'search'}>
      <input
        type="search"
        className="seen-field"
        style={seenInks(place)}
        placeholder={label}
        aria-label={label}
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </DeviceHand>
  );
};

export default SeenField;
