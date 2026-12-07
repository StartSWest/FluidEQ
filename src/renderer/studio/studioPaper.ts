/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useSyncExternalStore } from 'react';
import type { ScaleLinear, ScaleLogarithmic } from 'd3';
import type { IScenePack } from 'common/scenePacks';
import axisLabelWidth from '../graph/axisLabelWidth';
import {
  frequencyScale,
  frequencyTickFormat,
  gainScale,
  gainTickFormat,
  graphFrequencyRange,
  type IMarginLike,
} from '../graph/ChartController';
import {
  footRowRoom,
  sideFiguresReach,
  type ISideScale,
} from '../graph/footRowRoom';
import {
  frequencyLabelTicksFor,
  getAxisPadding,
  levelTickFormat,
  liveLevelScaleFor,
  sceneSpectrumRectFor,
} from '../graph/graphPaper';
import { gainAxisTicksFor, liveLevelTicksFor } from '../graph/sideFigureTicks';
import {
  GRID_BOTTOM_MARGIN,
  GRID_SIDE_MARGIN,
  plotTopMargin,
} from '../graph/plotMargins';
import { createFlagSetting } from '../utils/graphStorage';
import type { IStudioWave } from './studioWave';

/**
 * The graph's grid, laid over a scene on the Studio's stage.
 *
 * Not a picture of a grid: the graph's own gutters, scales and tick lists
 * (`graphPaper.ts`) worked out for the stage's size, and the band the scene
 * is handed moved into those gutters exactly as the graph moves it when its
 * grid is shown. So a line on the stage is where that line is on the graph,
 * and a peak's height against the level scale reads the same on both.
 *
 * The margins are the ruled graph's own (`plotMargins.ts`): its controls
 * strip floats inside the plot rather than over a band of its own, so the
 * headroom above the plot is a constant and the stage, which has no strip,
 * keeps exactly the same.
 */

export interface IStudioPaper {
  /** Where the ruled drawing starts inside the stage, as on the graph card. */
  margins: IMarginLike;
  /** The gutters the scales' labels live in, inside that drawing. */
  padding: IMarginLike;
  width: number;
  height: number;
  frequency: ScaleLogarithmic<number, number>;
  gain: ScaleLinear<number, number>;
  level: ScaleLinear<number, number>;
  /** The gain labels down the left: as many as fit one above another. */
  gainTicks: number[];
  levelTicks: number[];
  /**
   * The decades named along the bottom: those that fit side by side and
   * beside the side scales' corner figures on the same row.
   */
  frequencyLabels: number[];
  /**
   * How far in from the plot's left and right edges the side scales'
   * figures reach. They stand inside the plot, as on the graph, and the
   * stage's plate and corner buttons keep clear of them.
   */
  sideReach: readonly [number, number];
  /** The band the scene is handed, `[left, right, bottom, top]`. */
  spectrumRect: readonly [number, number, number, number];
}

/**
 * What the paper names along its scales, and how far the side scales'
 * figures reach, measured in the font on screen as the graph measures them
 * (`footRowRoom`).
 */
const labelsFor = (
  frequency: ScaleLogarithmic<number, number>,
  gain: ScaleLinear<number, number>,
  level: ScaleLinear<number, number>,
  floor: number,
) => {
  const gainTicks = gainAxisTicksFor(gain);
  const levelTicks = liveLevelTicksFor(level);
  const sides: readonly [ISideScale, ISideScale] = [
    { values: gainTicks, scale: gain, format: gainTickFormat },
    { values: levelTicks, scale: level, format: levelTickFormat },
  ];
  return {
    gainTicks,
    levelTicks,
    frequencyLabels: frequencyLabelTicksFor(
      frequency,
      footRowRoom({
        floor,
        sides,
        nameFormat: frequencyTickFormat,
        measure: axisLabelWidth,
      }),
    ),
    sideReach: [
      sideFiguresReach(sides[0], axisLabelWidth),
      sideFiguresReach(sides[1], axisLabelWidth),
    ] as const,
  };
};

/**
 * `range` is the span the graph's View menu shows, so a line on the stage is
 * where the member's own graph draws it: the stage used to rule the default
 * span whatever they had chosen, and a scene measured there sat elsewhere on
 * their graph.
 */
export const studioPaper = (
  width: number,
  height: number,
  pack: Pick<IScenePack, 'spectrumRange'>,
  wave: IStudioWave,
  range: readonly [number, number] = graphFrequencyRange(false),
): IStudioPaper => {
  const margins: IMarginLike = {
    top: plotTopMargin(false),
    right: GRID_SIDE_MARGIN,
    bottom: GRID_BOTTOM_MARGIN,
    left: GRID_SIDE_MARGIN,
  };
  const padding = getAxisPadding(false);
  const drawnWidth = Math.max(width - margins.left - margins.right, 0);
  const drawnHeight = Math.max(height - margins.top - margins.bottom, 0);
  const frequency = frequencyScale(
    drawnWidth,
    padding.left,
    padding.right,
    range,
  );
  const gain = gainScale(drawnHeight, padding.top, padding.bottom);
  const level = liveLevelScaleFor({
    gain,
    spectrumRange: pack.spectrumRange,
    liveCurve: { heightScale: wave.height, verticalPosition: wave.position },
    height,
    marginTop: margins.top,
  });
  return {
    margins,
    padding,
    width: drawnWidth,
    height: drawnHeight,
    frequency,
    gain,
    level,
    ...labelsFor(frequency, gain, level, drawnHeight - padding.bottom),
    spectrumRect: sceneSpectrumRectFor({
      frequency,
      level,
      margins,
      width,
      height,
    }),
  };
};

const grow = (margin: IMarginLike, scale: number): IMarginLike => ({
  top: margin.top * scale,
  right: margin.right * scale,
  bottom: margin.bottom * scale,
  left: margin.left * scale,
});

/**
 * The paper as a closer look at the stage shows it: every rule at `scale`
 * times its place and the type at its own size, with as many names along each
 * scale as the larger plot has room for.
 *
 * The band stays the unmagnified paper's. A closer look is the same picture
 * drawn larger — the scene is handed the same band at every zoom — so a
 * frequency stays under its line however far in the member looks. The grid
 * used to be taken off the stage the moment it was zoomed, which left nothing
 * to measure a wave against exactly when somebody was looking closely.
 */
export const magnifiedPaper = (
  paper: IStudioPaper,
  scale: number,
): IStudioPaper => {
  const frequency = paper.frequency
    .copy()
    .range(paper.frequency.range().map((x) => x * scale));
  const gain = paper.gain
    .copy()
    .range(paper.gain.range().map((y) => y * scale));
  const level = paper.level
    .copy()
    .range(paper.level.range().map((y) => y * scale));
  const padding = grow(paper.padding, scale);
  const height = paper.height * scale;
  return {
    margins: grow(paper.margins, scale),
    padding,
    width: paper.width * scale,
    height,
    frequency,
    gain,
    level,
    ...labelsFor(frequency, gain, level, height - padding.bottom),
    spectrumRect: paper.spectrumRect,
  };
};

/**
 * Whether the stage shows the graph's grid. Off at first, as the Studio has
 * always shown a scene; remembered, because somebody measuring a wave wants
 * the ruler still there on the next project.
 */
const gridSetting = createFlagSetting('fluideq.studioGrid', false);

export const setStudioGridShown = (next: boolean) => gridSetting.set(next);
export const useStudioGridShown = () =>
  useSyncExternalStore(gridSetting.subscribe, gridSetting.get, () => false);
