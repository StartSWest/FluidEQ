/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useId, type CSSProperties, type ReactNode } from 'react';

/**
 * The week of Plus as a dial (FluidWallpapers' own picture of its trial):
 * one arc for each day, lit in Plus's tones for the days still to come, ink
 * for the days gone. Large on the offer (every day lit, filling in once as it
 * opens), full when it starts, small beside the member's line with the days
 * left, and empty when it ends. Decoration: the words beside it always say
 * the same thing, so it is hidden from screen readers.
 */

const VIEW = 100;
const CENTRE = VIEW / 2;
const RADIUS = 43;
/** Degrees left open between two days. */
const GAP = 13;

const point = (degrees: number): [number, number] => {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [
    CENTRE + RADIUS * Math.cos(radians),
    CENTRE + RADIUS * Math.sin(radians),
  ];
};

/** The arc of day `index` of `days`, clockwise from the top. */
export const dayArc = (index: number, days: number): string => {
  const span = 360 / days;
  const from = index * span + GAP / 2;
  const to = (index + 1) * span - GAP / 2;
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};

export default function WeekDial({
  days,
  lit,
  fill = false,
  className = '',
  children,
}: {
  /** The trial's length (seven). */
  days: number;
  /** The days still to come, lit; the rest (the first ones) gone. */
  lit: number;
  /** Fill in once, a day at a time, as it first shows (the offer). */
  fill?: boolean;
  className?: string;
  /** What sits in the middle: the number, the Plus mark, or nothing. */
  children?: ReactNode;
}) {
  // An id safe inside url(#…): useId's own carries punctuation.
  const gradient = `week-dial-${useId().replace(/[^A-Za-z0-9_-]/g, '')}`;
  const count = Math.max(1, Math.min(31, Math.round(days)));
  const shown = Math.max(0, Math.min(count, Math.round(lit)));
  return (
    <span
      className={`week-dial${fill ? ' week-dial--fill' : ''}${
        className ? ` ${className}` : ''
      }`}
      aria-hidden="true"
    >
      <svg
        className="week-dial__ring"
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        focusable="false"
      >
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" className="week-dial__from" />
            <stop offset="1" className="week-dial__to" />
          </linearGradient>
        </defs>
        {Array.from({ length: count }, (_, index) => {
          // The days gone are the first ones: the dial empties clockwise.
          const on = index >= count - shown;
          return (
            <path
              // A day's place on the ring is what it is; the ring never reorders.
              // eslint-disable-next-line react/no-array-index-key -- see above
              key={index}
              className={`week-dial__day${on ? ' is-lit' : ''}`}
              d={dayArc(index, count)}
              // Inline, because the stylesheet's ink for a day gone would
              // win over a presentation attribute; the gradient's id is this
              // dial's own.
              style={
                {
                  '--day': index,
                  ...(on ? { stroke: `url(#${gradient})` } : {}),
                } as CSSProperties
              }
            />
          );
        })}
      </svg>
      {children !== undefined && (
        <span className="week-dial__middle">{children}</span>
      )}
    </span>
  );
}
