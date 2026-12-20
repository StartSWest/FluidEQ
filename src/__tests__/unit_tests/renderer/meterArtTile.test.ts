/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A pack-drawn meter's background ends cleanly on the card's foot (Ivan,
 * 2026-12-16, on Blueprint's grid cut off at the bottom: "unless it gets
 * aligned at the bottom"): its picture has a tile's corner on the plate's
 * foot at every side bar height, centred across, so a grid or a weave ends
 * on the edge and is cut the same on both sides.
 */

import { artPlateRect, plateTileOrigin } from 'renderer/graph/meter/meterArt';
import { tileOrigin } from 'renderer/graph/meter/meterArtKit';

const WIDTH = 96;
/** A 1K screen's short window, a normal one, a tall one, and heights between. */
const HEIGHTS = [160, 187, 242, 301, 430, 719];
/** The plate tiles the twenty theme meters use. */
const TILES = [60, 64, 72, 80, 96, 100, 110, 120];

const onAFoot = (origin: number, foot: number, tile: number) => {
  const rest = (((foot - origin) % tile) + tile) % tile;
  return rest < 1e-9 || tile - rest < 1e-9;
};

describe("a pack-drawn meter's background", () => {
  it("ends on the plate's foot at every height, centred across", () => {
    HEIGHTS.forEach((height) => {
      const plate = artPlateRect(WIDTH, height);
      const foot = plate.y + plate.height;
      TILES.forEach((tile) => {
        const origin = plateTileOrigin(WIDTH, height, tile);
        expect(onAFoot(origin.y, foot, tile)).toBe(true);
        expect(origin.x + tile / 2).toBeCloseTo(plate.x + plate.width / 2);
      });
    });
  });

  it("starts a level's texture on the foot of its well", () => {
    // A well 16 wide from 30, tiles of 8: a tile's corner on its foot, centred.
    expect(tileOrigin(30, 16, 400, 8)).toEqual({ x: 34, y: 400 });
  });

  it('control: laid from the canvas corner, the pattern ended mid-tile on the foot', () => {
    const misaligned = HEIGHTS.filter((height) => {
      const plate = artPlateRect(WIDTH, height);
      return !onAFoot(0, plate.y + plate.height, 80);
    });
    expect(misaligned.length).toBeGreaterThan(0);
  });
});
