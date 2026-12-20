/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IKnobStroke } from '../../common/controlsPack';

/** The sweep runs 270° from the lower left, as the app's own knob's does. */
export const SWEEP_START_DEG = 135;
export const SWEEP_DEG = 270;
export const CENTRE = 36;
/** A ring's length is 100; its travel is the first 75 of it. */
export const TRAVEL = 75;

export const round = (value: number) => Math.round(value * 1000) / 1000;

/** The angle, in degrees, of a share of the travel (0 to 100) along the sweep. */
export const sweepAngle = (share: number) =>
  SWEEP_START_DEG + (share / 100) * SWEEP_DEG;

export const pointAt = (share: number, radius: number) => {
  const angle = (sweepAngle(share) * Math.PI) / 180;
  return {
    x: CENTRE + radius * Math.cos(angle),
    y: CENTRE + radius * Math.sin(angle),
  };
};

/** Which lamp of a lamp ring the dial points at. */
export const headLamp = (
  { count }: NonNullable<IKnobStroke['lamps']>,
  progress: number,
) => Math.round((progress / 100) * (count - 1));

/**
 * The lamps a lamp ring's value lights, whole: each the value's stretch
 * reaches, so a lamp lights as a printed mark under a lit stretch would and
 * is never cut in half where the stretch ends. The one the dial points at
 * lights too on a dial showing no stretch, to say where it stands, and on a
 * ring that lifts its head (`lift`), which is where the dial stands.
 */
export const litLamps = (
  lamps: NonNullable<IKnobStroke['lamps']>,
  progress: number,
  from: number,
  length: number,
  showsArc: boolean,
) => {
  const { count, fill, lift } = lamps;
  const step = 100 / (count - 1);
  // Half a lamp, along the travel's hundred.
  const half = (step * fill) / 2;
  const head = headLamp(lamps, progress);
  if (!showsArc) {
    return [head];
  }
  return Array.from({ length: count }, (_, index) => index).filter(
    (index) =>
      (lift !== undefined && index === head) ||
      (index * step + half >= from && index * step - half <= from + length),
  );
};

/**
 * A lit lamp's colour: where its place along the run puts it between the
 * stroke's colour and the one it runs to, lifted towards white where the
 * dial points at it and the pack says so. `colour` is the stroke's colour
 * variable; its run's end is the same name with `-to`.
 */
export const litLampColour = (
  lamps: NonNullable<IKnobStroke['lamps']>,
  index: number,
  colour: string,
  isHead: boolean,
) => {
  const along = index / (lamps.count - 1);
  const own = `color-mix(in oklab, var(${colour}), var(${colour}-to) ${round(along * 100)}%)`;
  const lift = isHead ? (lamps.lift ?? 0) : 0;
  return lift > 0
    ? `color-mix(in oklab, ${own}, white ${round(lift * 100)}%)`
    : own;
};
