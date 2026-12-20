/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { eqGainScale, gainScale } from 'renderer/graph/ChartController';
import {
  clearOfTop,
  getAxisPadding,
  getDrawingPadding,
  liveLevelScaleFor,
} from 'renderer/graph/graphPaper';

/**
 * In full screen the scales start under the row of options (Ivan,
 * 2026-12-10: "wave height needs to be only max under the options bar ...
 * never more than that or into the app header").
 */
const HEIGHT = 1300;
const FOOT = 118;

const tops = (clearance: number, isGridHidden: boolean) => {
  const drawing = clearOfTop(getDrawingPadding(isGridHidden, true), clearance);
  const axis = clearOfTop(getAxisPadding(isGridHidden, true), clearance);
  const gain = gainScale(HEIGHT, drawing.top, drawing.bottom);
  const wave = (spectrumRange?: readonly [number, number]) =>
    Math.min(
      ...liveLevelScaleFor({
        gain,
        spectrumRange,
        liveCurve: {
          isFlipped: false,
          isHalfHeight: false,
          isFromCentre: false,
          heightScale: 1,
          verticalPosition: 0,
        },
        height: HEIGHT,
        marginTop: 0,
      })
        .range()
        .map(Number),
    );
  return {
    wave: wave(),
    scene: wave([0, 1]),
    eq: Math.min(
      ...eqGainScale(HEIGHT, axis.top, axis.bottom).range().map(Number),
    ),
  };
};

it.each([true, false])(
  'a wave at full height stops under what stands over the plot (grid off: %s)',
  (isGridHidden) => {
    const { wave, scene, eq } = tops(FOOT, isGridHidden);
    expect(wave).toBeGreaterThanOrEqual(FOOT);
    expect(scene).toBeGreaterThanOrEqual(FOOT);
    expect(eq).toBeGreaterThanOrEqual(FOOT);
    // Control: with nothing over it, it reaches the top as it always did.
    expect(tops(0, isGridHidden).wave).toBeLessThan(20);
  },
);
