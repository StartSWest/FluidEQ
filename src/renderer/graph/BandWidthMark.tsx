/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IWidthHold } from './widthHold';

/** Half the height of the short stop at each end. */
const STOP = 7;
/** From the node to where the line begins. */
const CLEAR = 1;
/** The figure's plate, and how far past a stop it stands. */
const PLATE = { width: 48, height: 18, gap: 9 };

const plateAt = ({ grips: { low, high }, axis, x, y, reach }: IWidthHold) => {
  const room = PLATE.gap + PLATE.width;
  if (high !== undefined && high + room < axis.right) {
    return { x: high + PLATE.gap, y: y - PLATE.height / 2 };
  }
  if (low !== undefined && low - room > axis.left) {
    return { x: low - room, y: y - PLATE.height / 2 };
  }
  // As wide as the plot: over the node, which is always on it.
  return {
    x: Math.min(
      axis.right - PLATE.width,
      Math.max(axis.left, x - PLATE.width / 2),
    ),
    y: y - reach - PLATE.gap - PLATE.height,
  };
};

/**
 * FluidEQ's own drawing of a band's width: a thin line from its node to each
 * end, closed by a short upright stop. Upright, so that upon the next band's
 * round node it still reads as the end of a width and not as a band. The Q is
 * written only while a hand or the keyboard is on it (`BandWidthGrips.scss`).
 */
const BandWidthMark = ({ width }: { width: IWidthHold }) => {
  const { grips, x, y, reach, quality } = width;
  const { low, high } = grips;
  const line = [
    low === undefined ? '' : `M${x - reach - CLEAR},${y}H${low}`,
    high === undefined ? '' : `M${x + reach + CLEAR},${y}H${high}`,
  ].join('');
  const stops = [low, high]
    .map((at) => (at === undefined ? '' : `M${at},${y - STOP}v${STOP * 2}`))
    .join('');
  const plate = plateAt(width);
  return (
    <g className="graph-width__mark" aria-hidden="true">
      {/* A dark edge under the stops, or a bright trace swallows them. None
          under the line: on a flat EQ it lies on the curve, and an edge cut
          the curve in two there. */}
      <path className="graph-width__edge" d={stops} />
      <path className="graph-width__line" d={line} />
      <path className="graph-width__stops" d={stops} />
      <g className="graph-width__figure">
        <rect
          x={plate.x}
          y={plate.y}
          width={PLATE.width}
          height={PLATE.height}
          rx={4}
        />
        <text
          x={plate.x + PLATE.width / 2}
          y={plate.y + PLATE.height / 2}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {`Q ${quality.toFixed(2)}`}
        </text>
      </g>
    </g>
  );
};

export default BandWidthMark;
