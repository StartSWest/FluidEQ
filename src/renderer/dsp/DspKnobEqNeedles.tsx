/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useRef, type CSSProperties } from 'react';
import {
  useLiveAudioCapture,
  useLiveAudioFrameListener,
} from '../audio/LiveAudioContext';
import { LEVEL_FLOOR_DB } from '../graph/outputLevel';
import { useTranslation } from '../utils/I18nContext';

/**
 * Where a needle rests and where it ends, in degrees either side of
 * upright, about a pivot under the scale.
 */
const REST_DEG = -47;
const FULL_DEG = 47;
const PIVOT_X = 100;
const PIVOT_Y = 126;
/**
 * What the output's level reads as 0 VU, dBFS. Music the rack has levelled
 * plays about here, so a needle spends a song round the top of its scale's
 * black, the way a meter on a console does, and reaches the red on peaks.
 */
const ZERO_VU_DBFS = -14;
/** The top of the scale, VU. */
const TOP_VU = 3;
/**
 * How fast a needle follows, as a share of what is left to go each
 * millisecond: about the third of a second a meter's needle takes to arrive
 * and a little longer to fall back, which is what makes it a needle and not
 * a bar.
 */
const RISE_PER_MS = 0.012;
const FALL_PER_MS = 0.007;
/** The most one frame may count for: a window that slept does not leap. */
const MAX_STEP_MS = 64;
/** Nearer than this to where it is going, a needle has arrived. */
const SETTLED = 0.0005;

/** A level on the scale: 0 at rest, 1 at its top, as a meter's law spreads it. */
const shareOfVu = (vu: number) =>
  Math.min(1, Math.max(0, 10 ** (vu / 20) / 10 ** (TOP_VU / 20)));

const turnOf = (share: number) =>
  `rotate(${REST_DEG + share * (FULL_DEG - REST_DEG)} ${PIVOT_X} ${PIVOT_Y})`;

const VU_MARKS = [-20, -10, -7, -5, -3, -1, 0, 1, 2, 3] as const;
const VU_NAMED: readonly number[] = [-20, -10, -5, 0, 3];

const onScale = (share: number, radius: number) => {
  const angle = ((REST_DEG + share * (FULL_DEG - REST_DEG)) * Math.PI) / 180;
  return {
    x: PIVOT_X + radius * Math.sin(angle),
    y: PIVOT_Y - radius * Math.cos(angle),
  };
};

const arcOf = (from: number, to: number, radius: number) => {
  const start = onScale(from, radius);
  const end = onScale(to, radius);
  return `M${start.x.toFixed(2)} ${start.y.toFixed(2)}A${radius} ${radius} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
};

const SIDES = ['L', 'R'] as const;

interface IDspKnobEqNeedlesProps {
  /** Whether the stage is on: off, the needles lie at rest. */
  isOn: boolean;
  /** Texture, 0 to 1: the lamp behind the scales warms with it. */
  glow: number;
}

/**
 * THE KNOB EQ'S NEEDLES: the level of the output, left and right, on two
 * meters over the knobs, where a curve would be on any other equaliser
 * (Ivan, 2026-12-11: "I dont think showing the graph on top is ideal, the
 * whole purpose is to make user feel analogic").
 *
 * They read what the window already measures of the output (the capture the
 * graph's own level meter reads, `OutputLevelMeter`), so they show the
 * sound as it is heard, the whole rack through. A meter is a reading, not
 * an ornament, so it moves with animations off as the app's other meters do.
 *
 * Each needle is turned straight on its element, a frame at a time while it
 * has somewhere to go and not at all once it has arrived: sixty frames a
 * second redraw one line, and the page under it is never rendered again.
 */
const DspKnobEqNeedles = ({ isOn, glow }: IDspKnobEqNeedlesProps) => {
  const { t } = useTranslation();
  const needles = useRef<(SVGGElement | null)[]>([null, null]);
  const targets = useRef<[number, number]>([0, 0]);
  const shown = useRef<[number, number]>([0, 0]);
  const frame = useRef(0);
  const last = useRef<number | undefined>(undefined);

  useLiveAudioCapture(isOn);

  const step = useCallback((now: number) => {
    const elapsed =
      last.current === undefined
        ? 0
        : Math.min(MAX_STEP_MS, now - last.current);
    last.current = now;
    let isMoving = false;
    shown.current = shown.current.map((at, index) => {
      const target = targets.current[index];
      const rate = target > at ? RISE_PER_MS : FALL_PER_MS;
      const next = at + (target - at) * Math.min(1, rate * elapsed);
      const arrived = Math.abs(target - next) < SETTLED;
      isMoving = isMoving || !arrived;
      const settled = arrived ? target : next;
      needles.current[index]?.setAttribute('transform', turnOf(settled));
      return settled;
    }) as [number, number];
    if (isMoving) {
      frame.current = requestAnimationFrame(step);
    } else {
      frame.current = 0;
      last.current = undefined;
    }
  }, []);

  const aim = useCallback(
    (left: number, right: number) => {
      targets.current = [left, right];
      if (frame.current === 0) {
        frame.current = requestAnimationFrame(step);
      }
    },
    [step],
  );

  useLiveAudioFrameListener(({ outputLevels }) => {
    if (!isOn) {
      return;
    }
    const shareAt = (index: number) =>
      shareOfVu(
        (outputLevels[index]?.levelDb ?? LEVEL_FLOOR_DB) - ZERO_VU_DBFS,
      );
    // One channel is both: a mono output reads the same on the two meters.
    aim(shareAt(0), shareAt(outputLevels.length > 1 ? 1 : 0));
  });

  // Switched off, the needles fall back to rest by the same weight.
  useEffect(() => {
    if (!isOn) {
      aim(0, 0);
    }
  }, [aim, isOn]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return (
    <div
      className={`dsp-knob-eq__meters${isOn ? '' : ' is-off'}`}
      role="img"
      aria-label={t('dsp.knobEq.meters')}
      style={{ '--knob-eq-glow': isOn ? glow : 0 } as CSSProperties}
    >
      {SIDES.map((side, index) => (
        <svg
          key={side}
          className="dsp-knob-eq__meter"
          viewBox="0 0 200 112"
          aria-hidden="true"
        >
          <path className="dsp-knob-eq__scale" d={arcOf(0, shareOfVu(0), 84)} />
          <path
            className="dsp-knob-eq__scale is-hot"
            d={arcOf(shareOfVu(0), 1, 82.5)}
          />
          {VU_MARKS.map((vu) => {
            const isNamed = VU_NAMED.includes(vu);
            const from = onScale(shareOfVu(vu), 84);
            const to = onScale(shareOfVu(vu), isNamed ? 93 : 89);
            const name = onScale(shareOfVu(vu), 100);
            return (
              <g key={vu} className={vu > 0 ? 'is-hot' : undefined}>
                <line
                  className="dsp-knob-eq__tick"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
                {isNamed && (
                  <text
                    className="dsp-knob-eq__figure"
                    x={name.x}
                    y={name.y + 3}
                  >
                    {Math.abs(vu)}
                  </text>
                )}
              </g>
            );
          })}
          <text className="dsp-knob-eq__vu" x="100" y="78">
            VU
          </text>
          <text className="dsp-knob-eq__side" x="16" y="100">
            {side}
          </text>
          <g
            ref={(element) => {
              needles.current[index] = element;
            }}
            transform={turnOf(0)}
          >
            <line
              className="dsp-knob-eq__needle"
              x1={PIVOT_X}
              y1={PIVOT_Y}
              x2={PIVOT_X}
              y2="36"
            />
          </g>
          <circle
            className="dsp-knob-eq__hub"
            cx={PIVOT_X}
            cy={PIVOT_Y}
            r="22"
          />
        </svg>
      ))}
    </div>
  );
};

export default DspKnobEqNeedles;
