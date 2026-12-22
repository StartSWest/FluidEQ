/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IKnobLayer, IKnobTurned } from './controlsPack';
import { isRecord, numberIn } from './controlsPackParts';
import type { TLookRefuse } from './lookPackRefuse';

const AT = 'controls.knob.turned';
const FRAMES: readonly [number, number] = [2, 24];
const PERIOD: readonly [number, number] = [3, 180];

/**
 * A knob's turned body, or none: each thing wrong with it is said, and the
 * knob's first layer is drawn standing still, as an older app draws it.
 *
 * `body` is the pack's own first layer, not the first that could be read:
 * with the body dropped, the mark on it would stand first and be drawn over.
 */
const readKnobTurned = (
  value: unknown,
  body: IKnobLayer | undefined,
  pictures: Record<string, string>,
  refuse: TLookRefuse,
): IKnobTurned | undefined => {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    refuse({ at: AT, wrong: 'not-an-object' });
    return undefined;
  }
  const picture =
    typeof value.picture === 'string' && pictures[value.picture] !== undefined
      ? value.picture
      : undefined;
  if (picture === undefined) {
    refuse({ at: `${AT}.picture`, wrong: 'no-such-picture' });
  }
  const said = numberIn(value.frames, ...FRAMES);
  const frames = Number.isInteger(said) ? said : undefined;
  if (frames === undefined) {
    refuse({ at: `${AT}.frames`, wrong: 'out-of-range', range: FRAMES });
  }
  const period = numberIn(value.period, ...PERIOD);
  if (period === undefined) {
    refuse({ at: `${AT}.period`, wrong: 'out-of-range', range: PERIOD });
  }
  if (body === undefined) {
    refuse({ at: 'controls.knob.layers.0', wrong: 'incomplete' });
  }
  return picture === undefined ||
    frames === undefined ||
    period === undefined ||
    body === undefined
    ? undefined
    : { picture, frames, period };
};

export default readKnobTurned;
