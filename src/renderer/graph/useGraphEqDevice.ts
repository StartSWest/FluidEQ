/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { startDevice, type IDeviceClient } from '../device/deviceClient';
import { useUnderstudy } from '../device/understudy';
import type { IDevicePlace } from '../device/devicePiece';
import { COMING, leaveDevice, type TWornDevice } from '../device/wornDevices';
import { useLightWindow } from '../utils/windowSide';
import type { ILabelBox } from './bandLabelLayout';
import { EQ_CURVE_ID, RIGHT_EAR_CURVE_ID } from './chartCurves';
import type {
  IChartCurveData,
  IChartPointData,
  IEditableChartPoint,
} from './ChartController';
import {
  GRAPH_EQ_DEVICE,
  graphEqState,
  type IGraphEqPlot,
} from './graphEqState';
import useWidthInHand, { type IWidthPlaces } from './useWidthInHand';
import type { IWidthHold } from './widthHold';
import '../styles/GraphEqDevice.scss';

interface IGraphEqDevice {
  /** Where its line is drawn, under the graph's names. */
  under: RefObject<HTMLDivElement | null>;
  /** Where its nodes are, over them. */
  over: RefObject<HTMLDivElement | null>;
  /** How far a node reaches round its band: what the hand takes hold of. */
  reach: CSSProperties | undefined;
  /** What the band in hand's node covers, from the band's own place. */
  node: ILabelBox | undefined;
  /** The grips at that node's sides, the theme's or FluidEQ's own. */
  width: IWidthHold | undefined;
}

const AT_REST = 'node';
const IN_HAND = 'node.picked';
/** One grip's own box round its place, for a theme whose node has them. */
const GRIP = 'node.width';
/** The graph's own nodes, with FluidEQ's own grips at their sides. */
const OWN_PLACES: IWidthPlaces = {};

/**
 * A node's hold never reaches much past half way to the next band's: with
 * thirty-one of them a press on the side of one took its neighbour.
 */
const HOLD_OF_GAP = 0.6;
/** But never less than a finger's width across. */
const LEAST_HOLD = 13;

/** What its line is drawn in, as the piece says with its node. */
const inkOf = (place: IDevicePlace | undefined): string | undefined =>
  place?.look && 'line' in place.look && typeof place.look.line === 'string'
    ? place.look.line
    : undefined;

/** The canvas for a plot that large, in the screen's own pixels. */
const canvasOf = (width: number, height: number) => {
  const ratio = Math.max(1, window.devicePixelRatio || 1);
  return [
    Math.round(width * ratio),
    Math.round(height * ratio),
    width,
  ] as const;
};

const reachOf = (
  rest: IDevicePlace,
  picked: IDevicePlace,
  gap: number,
): Record<string, number> => {
  const most = Math.max(LEAST_HOLD, gap * HOLD_OF_GAP);
  const left = ({ x }: IDevicePlace) => Math.max(x, -most);
  const width = (place: IDevicePlace) =>
    Math.min(place.x + place.w, most) - left(place);
  return {
    '--node-x': left(rest),
    '--node-y': rest.y,
    '--node-w': width(rest),
    '--node-h': rest.h,
    '--picked-x': left(picked),
    '--picked-y': picked.y,
    '--picked-w': width(picked),
    '--picked-h': picked.h,
  };
};

/**
 * The worn theme's own line and nodes on the main graph, played by the
 * device's player. It is told of a change in the very step the graph's handles
 * move in, and draws at no other time: nothing here runs with the music, and a
 * hand that moves faster than it draws is met by the newest place, never by a
 * queue of old ones (`devicePlayer.worker.ts`).
 */
const useGraphEqDevice = (
  piece: TWornDevice,
  data: readonly IChartCurveData[],
  own: readonly IChartPointData[] | undefined,
  points: readonly IEditableChartPoint[],
  plot: IGraphEqPlot,
  onInk?: (ink: string | undefined) => void,
): IGraphEqDevice => {
  const isWorn = piece !== undefined;
  const pointsOf = (id: string) =>
    isWorn ? data.find((curve) => curve.id === id)?.line.points : undefined;
  const line = pointsOf(EQ_CURVE_ID);
  const right = pointsOf(RIGHT_EAR_CURVE_ID);
  const { xScale, yScale, width, height, left, top } = plot;
  const { plotLeft, plotWidth, plotHeight } = plot;
  const isLight = useLightWindow();
  const [places, setPlaces] =
    useState<Readonly<Record<string, IDevicePlace>>>();
  // A theme that draws the nodes has the grips where it draws them too, and
  // none where it does not (Ivan, 2026-12-24: "that was only for some theme,
  // not all of them"). The window with no theme and Blued Steel, whose nodes
  // are the graph's own, have FluidEQ's.
  const grip = places?.[GRIP];
  const themePlaces = useMemo(() => grip && { grip }, [grip]);
  const bandWidth = useWidthInHand(
    points,
    isWorn ? themePlaces : OWN_PLACES,
    plot,
  );
  const state = useMemo(
    () =>
      isWorn
        ? graphEqState(
            { line, right, own },
            points,
            {
              xScale,
              yScale,
              width,
              height,
              left,
              top,
              plotLeft,
              plotWidth,
              plotHeight,
            },
            isLight,
            bandWidth,
          )
        : undefined,
    [
      isWorn,
      line,
      right,
      own,
      points,
      xScale,
      yScale,
      width,
      height,
      left,
      top,
      plotLeft,
      plotWidth,
      plotHeight,
      isLight,
      bandWidth,
    ],
  );
  const under = useRef<HTMLDivElement>(null);
  const over = useRef<HTMLDivElement>(null);
  const client = useRef<IDeviceClient>(undefined);
  const now = useRef(state);
  now.current = state;
  const understudies = useUnderstudy(
    piece === COMING ? undefined : piece,
    () => ({
      state: () => state,
      size: () => canvasOf(width, height),
      isDouble: true,
    }),
  );

  useLayoutEffect(() => {
    if (!piece || piece === COMING || !under.current || !over.current) {
      return undefined;
    }
    let isHere = true;
    const options = {
      over: over.current,
      onShown: () => {},
      onFailed: (why: string) => leaveDevice('sliders', GRAPH_EQ_DEVICE, why),
    };
    const ready = understudies.take(piece);
    ready?.client.moveTo(under.current, options);
    const started = ready?.client ?? startDevice(under.current, piece, options);
    client.current = started;
    setPlaces(ready?.drawn()?.plan.places);
    const ask = async () => {
      if (now.current) {
        const plan = await started.plan(now.current);
        if (isHere) {
          setPlaces(plan?.places);
        }
      }
    };
    ask();
    return () => {
      isHere = false;
      client.current = undefined;
      setPlaces(undefined);
      started.dispose();
    };
  }, [piece, understudies]);

  // What it draws before the canvas it draws on: a size told first was drawn
  // once with the places of the old one.
  useLayoutEffect(() => {
    if (state) {
      client.current?.state(state);
      understudies.tell();
    }
  }, [piece, state, understudies]);

  useLayoutEffect(() => {
    client.current?.size(...canvasOf(width, height));
  }, [piece, width, height]);

  // The legend names the line in the colour it is drawn in.
  const ink = inkOf(places?.[AT_REST]);
  useLayoutEffect(() => onInk?.(ink), [ink, onInk]);

  const rest = places?.[AT_REST];
  const picked = places?.[IN_HAND] ?? rest;
  return {
    under,
    over,
    reach:
      rest && picked
        ? reachOf(rest, picked, plotWidth / Math.max(1, points.length))
        : undefined,
    node: picked && {
      x: picked.x,
      y: picked.y,
      width: picked.w,
      height: picked.h,
    },
    width: bandWidth,
  };
};

export default useGraphEqDevice;
