/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useEffect, useState } from 'react';
import { getBandColor } from '../../utils/bandColors';
import type { TKnobDesign } from '../../utils/knobDesign';
import { useRainbowStops } from '../../utils/rainbowPalette';
import type { TSliderHandle } from '../../utils/sliderHandle';
import useReducedMotion from '../../utils/useReducedMotion';
import KnobArt from './KnobArt';
import PowerArt from './PowerArt';
import SliderArt from './SliderArt';

/** Where each of the sample's bands stands low to high, for its colour. */
const BANDS = [0.05, 0.38, 0.7, 0.98] as const;
/** How long one sway of the sample takes, in milliseconds a radian. */
const SWAY_MS = 520;
/** The most one frame may move it: a tab that slept does not leap. */
const MAX_STEP_MS = 64;

const sliderAt = (phase: number, index: number) =>
  0.5 + 0.3 * Math.sin(phase + index * 1.35);
const knobAt = (phase: number) => 50 + 34 * Math.sin(phase * 0.8);

interface IControlsSampleProps {
  slider: TSliderHandle;
  knob: TKnobDesign;
  /** Whether somebody is in the picker: it moves only while they are. */
  isLive: boolean;
}

/**
 * The picker's little sample (`ControlsPicker`): four sliders, and beside
 * them the power key over the dial that brings it, as the side bar stands
 * them, wearing whatever is under the pointer, swaying so a handle is seen
 * travelling and a dial turning before it is chosen (Ivan, 2026-12-11:
 * "have a nice setting to change them").
 *
 * It moves a frame at a time, on the browser's own frames, and only while
 * somebody is in the picker; with animations off it stands as it is, and so
 * does everything the choice is worn by: no handle or dial in the app moves
 * by itself.
 */
const ControlsSample = ({ slider, knob, isLive }: IControlsSampleProps) => {
  const rainbow = useRainbowStops();
  const isMotionReduced = useReducedMotion();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!isLive || isMotionReduced) {
      return undefined;
    }
    let last: number | undefined;
    let frame = 0;
    const step = (now: number) => {
      const elapsed =
        last === undefined ? 0 : Math.min(MAX_STEP_MS, now - last);
      last = now;
      setPhase((current) => current + elapsed / SWAY_MS);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [isLive, isMotionReduced]);

  return (
    <div className="controls-sample" aria-hidden="true">
      <div className="controls-sample__bands">
        {BANDS.map((band, index) => (
          <SliderArt
            key={band}
            handle={slider}
            at={sliderAt(phase, index)}
            colour={getBandColor(band, rainbow).color}
          />
        ))}
      </div>
      {/* The switch over the dial, as they stand in the app's side bar:
          FluidEQ's power, and the preamp's knob under it (Ivan, 2026-12-11:
          "I wanted the power button on top and the preamp below like the
          left pane"). */}
      <div className="controls-sample__side">
        <PowerArt design={knob} />
        <KnobArt design={knob} progress={knobAt(phase)} />
      </div>
    </div>
  );
};

export default ControlsSample;
