/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TStagePlace } from '../../common/stagePlaces';
import type { IDeviceControl } from './deviceDesk';

/**
 * A dial of the page as a device is told of it: its name on the stage
 * (`maximizer.level.drive` is the device's `level.drive`), where it stands and
 * how its reading is written.
 */

interface IDialReading {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  isDisabled: boolean;
}

/** From here on a frequency is written in kilohertz: five digits fit no window. */
const KILO_FROM = 10_000;

/** The reading as the device writes it: a real minus, and a plus on a lift. */
export const deviceFigure = ({
  value,
  min,
  max,
  step,
  unit,
}: Pick<IDialReading, 'value' | 'min' | 'max' | 'step' | 'unit'>): {
  text: string;
  unit: string;
} => {
  if (unit === 'Hz' && Math.abs(value) >= KILO_FROM) {
    return { text: (value / 1000).toFixed(1), unit: 'kHz' };
  }
  const reach = step < 1 ? Math.ceil(-Math.log10(step)) : 0;
  const size = Math.abs(value);
  // Two places under ten, so that a dial of twentieths says each of them;
  // the page's own knob has less room and rounds sooner.
  let most = 2;
  if (size >= 1000) {
    most = 0;
  } else if (size >= 10) {
    most = 1;
  }
  const decimals = Math.min(most, reach);
  const written = size.toFixed(decimals);
  if (Number(written) === 0) {
    return { text: written, unit };
  }
  const isLift = unit === 'dB' && min < 0 && max > 0;
  let sign = '';
  if (value < 0) {
    sign = '\u2212';
  } else if (isLift) {
    sign = '+';
  }
  return { text: `${sign}${written}`, unit };
};

export const deviceDialOf = (
  place: TStagePlace | undefined,
  reading: IDialReading,
): { id: string; control: IDeviceControl } | undefined => {
  if (place === undefined) {
    return undefined;
  }
  const { label, value, min, max, isDisabled } = reading;
  return {
    id: place.slice(place.indexOf('.') + 1),
    control: {
      value,
      text: { label, ...deviceFigure(reading), min, max, off: isDisabled },
    },
  };
};

/** What a picker shows, for the device's window: the name in force. */
export const pickedControl = (
  entries: readonly { id: string; name: string }[],
  activeId: string | undefined,
  none: string,
): IDeviceControl => ({
  text: { text: entries.find(({ id }) => id === activeId)?.name ?? none },
});
