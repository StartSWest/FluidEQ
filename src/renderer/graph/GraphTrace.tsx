/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useMemo } from 'react';
import { MAX_GAIN, MIN_GAIN } from 'common/constants';
import { resolveBuiltInLook } from 'common/customLooks';
import { DEFAULT_GRAPH_LOOK } from 'common/graphStyles';
import {
  isDrawnPicture,
  useIsDrawnStyleRefused,
  type TLookPicture,
} from '../utils/drawnStyles';
import { useDrawnStyleLook } from '../utils/graphStyle';
import DrawnStyleLayer from './DrawnStyleLayer';
import LiveTraceCanvas, { type ILiveTraceCanvasProps } from './LiveTraceCanvas';
// The spectrum's own ends, 20 Hz and 20 kHz: the EQ's (`common/constants`)
// start at 1 Hz, and drew every column under another frequency's line.
import { MAX_FREQUENCY, MIN_FREQUENCY } from './liveSpectrumFrames';
import { getWaveTransform } from './liveTracePaint';

/**
 * What stands in for a graph style the engine cannot draw here: the analyzer
 * (Ivan, 2026-12-21: "si no puede pintarla pondríamos un gráfico analyzer").
 * The app's own default is that look. Drawn on the page's own canvas, never by the engine that has just failed.
 */
const STAND_IN = resolveBuiltInLook(DEFAULT_GRAPH_LOOK);

/**
 * The graph's look wherever it is drawn as a wave: the graph itself, the
 * compact player and its fold, the Karaoke stage. A look on one of the app's
 * forms is the trace canvas's; a graph style with a drawing of its own is the
 * scene engine's, in the same box and on the same scales.
 */
export default function GraphTrace({
  picture,
  ...trace
}: Omit<ILiveTraceCanvasProps, 'picture'> & { picture?: TLookPicture }) {
  const { curves, xScale, yScale, width, height, offsetLeft, offsetTop } =
    trace;
  const chosen = useDrawnStyleLook();
  const shown = picture ?? chosen;
  const style = shown && isDrawnPicture(shown) ? shown : undefined;
  const isRefused = useIsDrawnStyleRefused(style?.lookId);
  const curve = curves[curves.length - 1];
  // Where the spectrum's own ends and the shared forty decibels stand in this
  // box, as a scene is told (`sceneSpectrumRectFor`). A drawing stands up:
  // the wave's height and position move it, never its orientation.
  const spectrumRect = useMemo(() => {
    const floor = Number(yScale(MIN_GAIN));
    const ceiling = Number(yScale(MAX_GAIN));
    const wave = curve
      ? getWaveTransform(
          {
            ...curve,
            isFlipped: false,
            isHalfHeight: false,
            isFromCentre: false,
          },
          floor,
          ceiling,
        )
      : { translateY: 0, scaleY: 1 };
    const up = (y: number) =>
      1 - (wave.translateY + wave.scaleY * y) / Math.max(1, height);
    const along = (frequency: number) =>
      Number(xScale(frequency)) / Math.max(1, width);
    return [
      along(MIN_FREQUENCY),
      along(MAX_FREQUENCY),
      up(floor),
      up(ceiling),
    ] as const;
  }, [curve, xScale, yScale, width, height]);
  if (!style) {
    const form = picture && !isDrawnPicture(picture) ? picture : undefined;
    // eslint-disable-next-line react/jsx-props-no-spreading -- the trace canvas's own props, handed on whole
    return <LiveTraceCanvas {...trace} picture={form} />;
  }
  // And the graph's own card says so, with why (`sceneTrouble.ts`), unless
  // the app put the look on by itself.
  if (isRefused) {
    // eslint-disable-next-line react/jsx-props-no-spreading -- the trace canvas's own props, handed on whole
    return <LiveTraceCanvas {...trace} picture={STAND_IN} />;
  }
  if (curves.length === 0) {
    return null;
  }
  return (
    <DrawnStyleLayer
      style={style}
      spectrumRect={spectrumRect}
      left={offsetLeft}
      top={offsetTop}
      width={width}
      height={height}
    />
  );
}
