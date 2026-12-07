/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TGridRect } from '../../../common/sceneGridCheck';
import { levelReach } from '../../../renderer/graph/sceneGridReading';

/**
 * How far up the band the grid check reads a level as reaching, from the
 * picture without it and the picture with it. Two things fooled the first
 * reading on Ridgeline, whose summits stood exactly on the line in every
 * picture: its frozen lake lights far under the band at every level, by
 * more than the summits' snow changes against a dusk sky, and the dips
 * between its peaks outnumber the summits. Each case here stands beside the
 * one that shows the rule is what makes the difference.
 */
describe('how far up the band a level is read as reaching', () => {
  const WIDTH = 200;
  const HEIGHT = 200;
  const BAND: TGridRect = [0, 1, 0.6, 0.92];
  const GREY = 0.5;

  /** A picture, its first row the bottom one, as `readPixels` gives it. */
  const picture = (light: (column: number, y: number) => number) => {
    const pixels = new Float32Array(WIDTH * HEIGHT);
    for (let row = 0; row < HEIGHT; row += 1) {
      for (let column = 0; column < WIDTH; column += 1) {
        pixels[row * WIDTH + column] = light(column, (row + 0.5) / HEIGHT);
      }
    }
    return pixels;
  };

  const WITHOUT = picture(() => GREY);

  // A row of peaks: summits on the line for eight columns in twenty, the
  // dips between them lower, rock up to their tops changing the picture by
  // under half what the lake and the scenery do.
  const SUMMIT = 0.92;
  const DIP = 0.84;
  const topOf = (column: number) => (column % 20 < 8 ? SUMMIT : DIP);
  const ROCK = GREY - 0.15;

  /** The peaks, a lake lit under `lakeTop`, and scenery in some columns. */
  const withLevel = ({
    lakeTop = 0,
    scenery = () => false,
  }: {
    lakeTop?: number;
    scenery?: (column: number) => boolean;
  }) =>
    picture((column, y) => {
      if (scenery(column) && y > 0.95 && y < 0.97) {
        return GREY + 0.45;
      }
      if (y < lakeTop) {
        return GREY - 0.5;
      }
      return y < topOf(column) ? ROCK : GREY;
    });

  const reach = (shown: Float32Array, rect: TGridRect = BAND) =>
    levelReach(WITHOUT, shown, WIDTH, HEIGHT, rect);

  it('reads a row of peaks at its summits, not in the dips between them', () => {
    // Six columns in ten are dips: the middle column read them, 10 dB short.
    expect(reach(withLevel({}))).toBeCloseTo(SUMMIT, 6);
  });

  it('is not pulled down by a lake lit far under the band', () => {
    expect(reach(withLevel({ lakeTop: 0.3 }))).toBeCloseTo(SUMMIT, 6);
  });

  it('weighs the same lake when the band reaches down to it', () => {
    // The control: with its floor at 0.3 the lake is in the rows the graph
    // can stand in, outshines the rock, and the reading falls to its edge.
    expect(reach(withLevel({ lakeTop: 0.3 }), [0, 1, 0.3, 0.92])).toBeCloseTo(
      0.3,
      6,
    );
  });

  it('is not lifted by scenery over the line in a fifth of the columns', () => {
    const fifth = (column: number) => column % 20 >= 8 && column % 20 < 12;
    expect(reach(withLevel({ scenery: fifth }))).toBeCloseTo(SUMMIT, 6);
  });

  it('is lifted by scenery over the line in more than a quarter of them', () => {
    // The control: the reading is a share of the columns, not the highest.
    const third = (column: number) => column % 20 >= 8 && column % 20 < 15;
    expect(reach(withLevel({ scenery: third }))).toBeCloseTo(0.97, 6);
  });

  it('reads a band hanging from the top at the tips that reach down', () => {
    const hanging: TGridRect = [0, 1, 0.92, 0.6];
    const shown = picture((column, y) =>
      y > (column % 20 < 8 ? 0.6 : 0.68) ? ROCK : GREY,
    );
    expect(reach(shown, hanging)).toBeCloseTo(0.6, 6);
  });

  it('reads nothing where nothing rose', () => {
    expect(reach(WITHOUT)).toBeUndefined();
  });
});
