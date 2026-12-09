/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The band a graph scene is handed in the Compact player (Ivan, 2026-12-09,
 * over "Afterglow Wave": "this new one I did is displaying too low"). The
 * amp handed the whole picture, -40 dB at the foot of its volume row, and
 * the seek bar, the keys and the volume row stand over the bottom 42% of it:
 * everything from -40 to -23 dB was drawn behind them. The band now stands
 * on the transport. Each case stands beside the one that must not change.
 */

import {
  PLAYER_PICTURE_HEIGHT,
  PLAYER_TRANSPORT_HEIGHT,
} from '../../../common/constants';
import { COMPACT_PLAYER_COVERED_SHARE } from '../../../common/stageShapes';
import { gridCheckCases } from '../../../renderer/studio/studioGridCheck';
import { studioPaper } from '../../../renderer/studio/studioPaper';
import {
  bandAboveControls,
  DEFAULT_STUDIO_WAVE,
  studioSpectrumRect,
} from '../../../renderer/studio/studioWave';

describe('a band standing on the controls', () => {
  it('lifts the floor onto them and keeps the top and the width', () => {
    const lifted = bandAboveControls([0, 1, 0, 1], 0.4);
    expect(lifted[0]).toBe(0);
    expect(lifted[1]).toBe(1);
    expect(lifted[2]).toBeCloseTo(0.4, 9);
    expect(lifted[3]).toBeCloseTo(1, 9);
  });

  it('keeps a band of the scene’s own in proportion inside what is left', () => {
    // Neon City's [0.2, 0.93] on a panel 40% covered.
    const [, , floor, top] = bandAboveControls([0, 1, 0.2, 0.93], 0.4);
    expect(floor).toBeCloseTo(0.4 + 0.2 * 0.6, 9);
    expect(top).toBeCloseTo(0.4 + 0.93 * 0.6, 9);
  });

  it('changes nothing where nothing is covered', () => {
    const band = [0.1, 0.9, 0.2, 0.8] as const;
    expect(bandAboveControls(band, 0)).toBe(band);
  });

  it('takes the transport’s share of the picture from the amp’s own sizes', () => {
    expect(COMPACT_PLAYER_COVERED_SHARE).toBeCloseTo(
      PLAYER_TRANSPORT_HEIGHT / PLAYER_PICTURE_HEIGHT,
      9,
    );
    // 129 of 309: the 128 of 308 the amp measured, to a pixel.
    expect(COMPACT_PLAYER_COVERED_SHARE).toBeCloseTo(128 / 308, 2);
  });
});

describe("the grid check's Compact player place", () => {
  const cases = gridCheckCases({}, DEFAULT_STUDIO_WAVE);
  const player = cases.find(({ shape }) => shape === 'compact-player');

  it('is the band the amp hands: the spectrum edge to edge, on the transport', () => {
    expect(player?.range).toEqual([20, 20000]);
    expect(player?.spectrumRect).toEqual(
      bandAboveControls(
        studioSpectrumRect({}, DEFAULT_STUDIO_WAVE),
        COMPACT_PLAYER_COVERED_SHARE,
      ),
    );
  });

  it('is not the graph’s band any more, which the other panels keep', () => {
    // The control: the graph's own gutters and scale, as every other panel
    // is still drawn with.
    expect(player?.spectrumRect).not.toEqual(
      studioPaper(480, 309, {}, DEFAULT_STUDIO_WAVE, [10, 20000]).spectrumRect,
    );
    const graph = cases.find(({ shape }) => shape === 'graph');
    expect(graph?.range).toEqual([10, 20000]);
  });
});
