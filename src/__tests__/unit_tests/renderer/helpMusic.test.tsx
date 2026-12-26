/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { render } from '@testing-library/react';
import { useLiveAudioFrames } from 'renderer/audio/LiveAudioContext';
import type { ILiveAudioFrame } from 'renderer/audio/liveFrameStore';
import { SPECTRUM_START } from 'renderer/graph/graphFrequencyRanges';
import HelpMusic from 'renderer/help/live/HelpMusic';

/** The first frame the made-up music hands the figure inside it. */
const firstFrame = (): ILiveAudioFrame => {
  const heard: ILiveAudioFrame[] = [];
  const Listener = () => {
    heard.push(useLiveAudioFrames().read());
    return null;
  };
  render(
    <HelpMusic>
      <Listener />
    </HelpMusic>,
  );
  return heard[0];
};

describe("the made-up music of Help's figures", () => {
  it("fills the graph from its left edge, below the meters' 20 Hz", () => {
    const { graphPoints, points } = firstFrame();
    expect(SPECTRUM_START).toBeLessThan(20);
    expect(graphPoints[0].x).toBeCloseTo(SPECTRUM_START, 6);
    expect(graphPoints[graphPoints.length - 1].x).toBeGreaterThanOrEqual(20000);
    expect(points[0].x).toBeCloseTo(20, 6);
    expect(points[points.length - 1].x).toBeCloseTo(20000, 3);
  });

  it('is one sound on both scales: the same height at the same pitch', () => {
    const { graphPoints, points } = firstFrame();
    points.slice(1, -1).forEach(({ x, y }) => {
      const above = graphPoints.findIndex((point) => point.x >= x);
      const [low, high] = [graphPoints[above - 1], graphPoints[above]];
      const between =
        low.y +
        ((high.y - low.y) * Math.log(x / low.x)) / Math.log(high.x / low.x);
      expect(Math.abs(between - y)).toBeLessThan(0.1);
    });
  });
});
