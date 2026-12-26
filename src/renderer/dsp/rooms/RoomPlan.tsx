/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TSpeakerAngles } from './recordedRoom';

const CENTRE = 60;
const RING = 43;

/**
 * A recorded room from above: the listener, and its speakers where they
 * stood. Small it is the room's glyph in a list, large its picture; the
 * stylesheet turns the detail on by size, so both are one drawing.
 */
const RoomPlan = ({ speakers }: { speakers: TSpeakerAngles }) => (
  <svg className="room-plan" viewBox="0 0 120 120" aria-hidden="true">
    <rect
      className="room-plan__walls"
      x="2"
      y="2"
      width="116"
      height="116"
      rx="7"
    />
    {speakers.map(([speaker, degrees]) => {
      const turn = (degrees * Math.PI) / 180;
      const x = CENTRE + RING * Math.sin(turn);
      const y = CENTRE - RING * Math.cos(turn);
      return (
        <g key={speaker}>
          <path className="room-plan__path" d={`M60 60 ${x} ${y}`} />
          <g transform={`translate(${x} ${y}) rotate(${degrees})`}>
            <rect
              className="room-plan__box"
              x="-5.5"
              y="-7.5"
              width="11"
              height="15"
              rx="1.8"
            />
            <circle className="room-plan__cone" cy="-2.4" r="2.6" />
            <circle className="room-plan__dot" cy="4" r="1.2" />
          </g>
        </g>
      );
    })}
    <ellipse className="room-plan__head" cx="60" cy="60" rx="7" ry="8.5" />
    <circle className="room-plan__head" cx="52.6" cy="60" r="1.9" />
    <circle className="room-plan__head" cx="67.4" cy="60" r="1.9" />
  </svg>
);

export default RoomPlan;
