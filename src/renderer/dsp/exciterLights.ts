/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  exciterBandEdgesForIndex,
  organicBandEdges,
  type IExciterSettings,
} from '../../common/dsp/chain';
import { readInk } from '../utils/theme';
import { LED, paintLights, type IStageHand } from './stageHand';

interface IExciterLights {
  settings: IExciterSettings;
  amounts: readonly number[];
  /** The sound's level at a frequency, 0 to 1; none while nothing is heard. */
  level: ((hz: number) => number) | undefined;
  hand: IStageHand;
  names: readonly string[];
  font: string;
  plot: { left: number; right: number; top: number; floor: number };
  toX: (hz: number) => number;
  toHz: (x: number) => number;
}

/**
 * The Exciter's picture as a desk's display: one panel of lights, dark where
 * nothing sounds, each band's stretch of the spectrum lit in the band's own
 * colour and its name over the frequency it works at. What each band is
 * adding stands as a brighter line of lights across it, the same figure the
 * level beside its fader shows.
 */
const paintExciterLights = (
  context: CanvasRenderingContext2D,
  {
    settings,
    amounts,
    level,
    hand,
    names,
    font,
    plot,
    toX,
    toHz,
  }: IExciterLights,
): void => {
  const { left, right, top, floor } = plot;
  const origin = { x: left, y: floor };
  const at = level && ((x: number) => level(toHz(x)));
  paintLights(context, {
    left,
    right,
    origin,
    top,
    level: () => 1,
    colour: readInk(0.055),
  });
  if (at) {
    paintLights(context, {
      left,
      right,
      origin,
      top,
      level: at,
      colour: readInk(0.2),
    });
  }
  const spans = settings.bands.map((band, index) => ({
    ...exciterBandEdgesForIndex(index, band.freqHz, band.range),
    at: band.freqHz,
    isOn: settings.enabled && band.enabled,
  }));
  const { focusHz, range } = settings.organic;
  spans.push({
    ...organicBandEdges(focusHz, range),
    at: focusHz,
    isOn: settings.enabled && settings.organic.enabled,
  });
  context.font = font;
  context.textAlign = 'center';
  context.textBaseline = 'top';
  spans.forEach(({ lowHz, highHz, at: centre, isOn }, index) => {
    const ink = hand.groups[index] ?? hand.groups[0] ?? '255, 255, 255';
    const from = toX(lowHz);
    const to = toX(highHz);
    if (isOn && at) {
      paintLights(context, {
        left: from,
        right: to,
        origin,
        top,
        level: at,
        colour: `rgba(${ink}, ${index === 3 ? 0.45 : 0.8})`,
      });
    }
    const amount = Math.min(1, amounts[index] ?? 0);
    if (isOn && amount > 0.02) {
      const rows = Math.floor((floor - top) / LED.height);
      const row = Math.max(1, Math.round(amount * rows));
      paintLights(context, {
        left: from,
        right: to,
        origin: { x: left, y: floor - (row - 1) * LED.height },
        top: floor - row * LED.height,
        level: () => 1,
        colour: `rgba(${ink}, 1)`,
      });
    }
    // The three bands are named; Organic is, too, while it plays.
    if (index < 3 || isOn) {
      const x = Math.round(toX(centre)) + 0.5;
      context.fillStyle = `rgba(${ink}, ${isOn ? 1 : 0.45})`;
      context.fillText(names[index] ?? '', x, index === 3 ? 18 : 6);
      context.strokeStyle = `rgba(${ink}, ${isOn ? 0.75 : 0.3})`;
      context.setLineDash([2, 3]);
      context.beginPath();
      context.moveTo(x, index === 3 ? 31 : 20);
      context.lineTo(x, floor);
      context.stroke();
      context.setLineDash([]);
    }
  });
};

export default paintExciterLights;
