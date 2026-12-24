/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.
*/

import useDialGesture, { type TTrackRun } from './dialGesture';
import type { IDialSweep } from './dialSweep';
import KnobView from './KnobView';
import { TRACK_RUNS, type TTrack } from './KnobTrack';

interface IKnobProps {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  sensitivity?: number;
  isDisabled: boolean;
  /** The caption under the number, and what assistive tech hears before it —
   * `Q` for a filter's width, `dB` for the preamp. */
  unit: string;
  /**
   * Where Ctrl+click puts the dial back to.
   *
   * Optional because not every knob has a meaningful home: a filter's Q has a
   * neutral 0.7 to return to, a preamp has 0, and a value with no such
   * position is better off with the gesture doing nothing than with it
   * inventing one. Omitting it disables the gesture rather than defaulting to
   * `min`, which would be a trapdoor to silence on anything measured in
   * decibels.
   */
  defaultValue?: number;
  /**
   * The value that stands at the top of the sweep, where the range does not
   * put it there by itself.
   *
   * Only the side bar's preamp needs it: -60 dB to +20 with its rest at 0,
   * the -60 side compressed into its half (`centredSweep`). Everything else
   * is read off the two ends (`dialGesture`).
   */
  centre?: number;
  /**
   * What Ctrl+click does, where going home is not the same as setting this
   * value.
   *
   * The EQ's gain dial shows one band but drives every band selected, and it
   * drives them by a delta so the selection keeps its shape. "Back to flat"
   * is the one thing that cannot be said that way: a delta large enough to
   * flatten the band being shown leaves the rest wherever that delta put
   * them, and it is no delta at all when the shown band is already at zero.
   * Given this, the gesture calls it instead of writing `defaultValue`.
   */
  onReset?: () => void;
  /**
   * What draws it where a DSP skin's arrangement says so: a fader or a rule
   * in the knob's place (`KnobTrack`), the same control behind it.
   */
  track?: TTrack;
  /**
   * How its range lies along what it is turned on, where a theme's device
   * drew a scale of its own (`device/deviceStage.tsx`).
   */
  sweep?: IDialSweep;
  /** The way the track runs from its low end, where not its drawing's own. */
  run?: TTrackRun;
  /** Its track is a wheel's, rolled from wherever it is taken. */
  isRolled?: boolean;
  handleChange: (newValue: number) => Promise<void>;
}

/**
 * The app's dial: the round knob with its reading under it (`KnobView`),
 * turned in a sweep (`dialGesture`). Every knob in the window is this or
 * `SteppedKnob`, the same knob turned a setting at a time.
 */
const Knob = ({
  name,
  value,
  min,
  max,
  step,
  sensitivity = 1,
  isDisabled,
  unit,
  defaultValue,
  centre,
  onReset,
  track,
  sweep,
  run,
  isRolled,
  handleChange,
}: IKnobProps) => {
  const view = useDialGesture({
    name,
    value,
    min,
    max,
    step,
    sensitivity,
    isDisabled,
    unit,
    defaultValue,
    centre,
    onReset,
    along: run ?? (track && TRACK_RUNS[track]),
    drawnSweep: sweep,
    isRolled,
    handleChange,
  });

  return (
    <KnobView view={view} unit={unit} isDisabled={isDisabled} track={track} />
  );
};

export default Knob;
