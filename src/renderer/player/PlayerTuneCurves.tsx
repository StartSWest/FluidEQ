/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import * as d3 from 'd3';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { IChartPointData } from '../graph/ChartController';
import { eqGainScale, frequencyScale } from '../graph/ChartController';
import { SPECTRUM_END, SPECTRUM_START } from '../graph/graphFrequencyRanges';
import shownCurves, { graphCurveOf } from '../graph/shownCurves';
import useResponseCurves from '../graph/useResponseCurves';
import { useHiddenCurves } from '../utils/graphStyle';
import type { TGraphCurve } from '../utils/graphViewSettings';
import { listenToAmpTouch } from './ampTuning';
import { PLAYER_PLOT_SPAN } from './playerTrace';
import '../styles/PlayerTuneCurves.scss';

/** The stay's animation, by its name in `PlayerTuneCurves.scss`. */
const STAY = 'player-tune-curves-stay';

/** Room over and under the ±20 dB so neither end of the EQ meets an edge. */
const PLOT_INSET = 10;

const stayOf = (layer: HTMLElement): Animation | undefined =>
  typeof layer.getAnimations === 'function'
    ? layer
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSAnimation &&
            animation.animationName === STAY,
        )
    : undefined;

/**
 * The stay from its start: held still while a press lasts, running out once
 * it is let go.
 */
const restartStay = (layer: HTMLElement, isHeld: boolean) => {
  const stay = stayOf(layer);
  if (!stay) {
    return;
  }
  stay.currentTime = 0;
  if (isHeld) {
    stay.pause();
  } else {
    stay.play();
  }
};

/** An id a `url(#…)` reference takes as it is. */
const plainId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

/**
 * How much the curve under the hand stands out, and the others stand back,
 * so it reads as twice the others' weight (Ivan, 2026-11-30: "make it just x2
 * the normales ones", then "still fat"). Measured in his window at x2 the
 * line was 4px over a 7px dark edge, and the others, at 40%, read as
 * hairlines: half again its width, an edge 1.5px wider than any line, and
 * the others at 60%.
 */
const FOCUS_SCALE = 1.5;
const BACK_OPACITY = 0.6;
/** The dark edge under each line, past the line itself. */
const EDGE_EXTRA = 1.5;

const CurvesDrawing = ({
  width,
  height,
  focus,
}: {
  width: number;
  height: number;
  /** The curve the hand is on, drawn bolder and over the rest. */
  focus: TGraphCurve | undefined;
}) => {
  const { appliedChartData } = useResponseCurves();
  const hidden = useHiddenCurves();
  const gradientId = `player-tune-gradient-${plainId(useId())}`;
  // The focused curve last, so it is drawn over every other.
  const curves = useMemo(() => {
    const shown = shownCurves(appliedChartData, hidden);
    const isFocus = (id: string) =>
      focus !== undefined && graphCurveOf(id) === focus;
    return [
      ...shown.filter((curve) => !isFocus(curve.id)),
      ...shown.filter((curve) => isFocus(curve.id)),
    ];
  }, [appliedChartData, hidden, focus]);
  // Over the span the panel's look is drawn on (`usePlayerTrace`), so a
  // band's bump stands over the bars it moves; up and down, the EQ's own
  // scale, compressed past ±20 dB as on the graph (`eqGainScale`), so a deep
  // output curve is drawn whole.
  const x = useMemo(
    () => frequencyScale(width, 0, 0, PLAYER_PLOT_SPAN),
    [width],
  );
  const y = useMemo(
    () => eqGainScale(height, PLOT_INSET, PLOT_INSET),
    [height],
  );
  const path = useMemo(
    () =>
      d3
        .line<IChartPointData>()
        .x((point) => x(point.x))
        .y((point) => y(point.y)),
    [x, y],
  );
  const stops = curves.find((curve) => curve.line.gradientStops?.length)?.line
    .gradientStops;

  return (
    <svg
      className="player-tune-curves__plot"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
    >
      {stops && (
        <defs>
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={x(SPECTRUM_START)}
            x2={x(SPECTRUM_END)}
            y1={0}
            y2={0}
          >
            {stops.map((stop) => (
              <stop
                key={`${stop.offset}-${stop.color}`}
                offset={`${Math.max(0, Math.min(1, stop.offset)) * 100}%`}
                stopColor={stop.color}
              />
            ))}
          </linearGradient>
        </defs>
      )}
      <line
        className="player-tune-curves__zero"
        x1={0}
        x2={width}
        y1={y(0)}
        y2={y(0)}
      />
      {curves.map((curve) => {
        const d = path(curve.line.points) ?? undefined;
        const stroke = curve.line.gradientStops?.length
          ? `url(#${gradientId})`
          : String(curve.line.color);
        // With a curve under the hand, it is the one to see (Ivan,
        // 2026-11-30: "show the curve in question bolder ... so is ez to
        // notice"): wider and whole; the rest stand back.
        const isFocus = focus !== undefined && graphCurveOf(curve.id) === focus;
        const lineWidth = curve.line.strokeWidth * (isFocus ? FOCUS_SCALE : 1);
        const opacity =
          (curve.line.opacity ?? 1) *
          (focus === undefined || isFocus ? 1 : BACK_OPACITY);
        return (
          <g
            key={curve.id}
            className={`player-tune-curves__curve${isFocus ? ' is-focus' : ''}`}
            opacity={isFocus ? 1 : opacity}
          >
            {/* A dark edge under each line, so it reads over the look's
                bright bars and over a scene's sky alike. */}
            <path
              className="player-tune-curves__edge"
              d={d}
              strokeWidth={lineWidth + EDGE_EXTRA}
            />
            {curve.line.glow && !isFocus && (
              <path
                className="player-tune-curves__halo"
                d={d}
                stroke={stroke}
                strokeWidth={lineWidth + 8}
              />
            )}
            <path
              className={`player-tune-curves__line${
                curve.line.dashed ? ' is-dashed' : ''
              }`}
              d={d}
              stroke={stroke}
              strokeWidth={lineWidth}
            />
          </g>
        );
      })}
    </svg>
  );
};

/**
 * THE CURVES WHILE THE SOUND IS BEING TUNED (Ivan, 2026-11-30: "in the amp
 * ui for the moment user is tunning I wanna show the curves IN THE GRAHP AND
 * after user dont touch more after 2 secs they get hiden again"): every
 * layer's curve as the main graph draws it (`useResponseCurves`, the View
 * menu's hidden ones left off), laid over the top panel's picture from the
 * first touch of a fader or a Tone dial (`ampTuning.ts`).
 *
 * The two seconds are the picture's stay, a CSS animation
 * (`PlayerTuneCurves.scss`) that each touch starts again and a press holds
 * at its start; the curves leave when it ends, on its own `animationend`.
 * Not mounted between touches: the curves are built only while they are
 * shown.
 */
const PlayerTuneCurves = () => {
  const [isShown, setShown] = useState(false);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const layerRef = useRef<HTMLDivElement>(null);
  const isHeldRef = useRef(false);
  const [focus, setFocus] = useState<TGraphCurve>();

  useEffect(
    () =>
      listenToAmpTouch((touch, curve) => {
        if (touch === 'hold') {
          isHeldRef.current = true;
        } else if (touch === 'release') {
          isHeldRef.current = false;
        }
        // A release names nothing: the curve stays the one last moved.
        if (curve) {
          setFocus(curve);
        }
        setShown(true);
        const layer = layerRef.current;
        if (layer) {
          restartStay(layer, isHeldRef.current);
        }
      }),
    [],
  );

  // A press that brought the curves on holds their stay from its first frame.
  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!isShown || !layer) {
      return undefined;
    }
    if (isHeldRef.current) {
      restartStay(layer, true);
    }
    if (typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      setBox((was) =>
        was.width === width && was.height === height ? was : { width, height },
      );
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, [isShown]);

  if (!isShown) {
    return null;
  }
  return (
    <div
      ref={layerRef}
      className="player-tune-curves"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === STAY && !isHeldRef.current) {
          setShown(false);
        }
      }}
    >
      {box.width > 0 && box.height > 0 && (
        <CurvesDrawing width={box.width} height={box.height} focus={focus} />
      )}
    </div>
  );
};

export default PlayerTuneCurves;
