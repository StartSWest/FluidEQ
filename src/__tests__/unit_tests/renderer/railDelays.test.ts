/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The milliseconds beside each filter of the DSP's rail: the page's own list
 * of delays, read by filter (Ivan, 2026-12-24).
 */

import type { IEngineLatency } from 'common/engineHealth';
import { railDelayFrames } from 'renderer/dsp/railDelays';

const MINIMUM = { curve: false, headset: false };

const latency = (parts: IEngineLatency['parts']): IEngineLatency => ({
  rate: 48000,
  frames: parts.reduce((sum, { frames }) => sum + frames, 0),
  parts,
});

describe('railDelayFrames', () => {
  it('is what the engine lists for the filter', () => {
    const listed = latency([
      { stage: 'deEsser', frames: 128 },
      { stage: 'bassPunch', frames: 0 },
    ]);
    expect(railDelayFrames('deEsser', listed, MINIMUM)).toBe(128);
    // On, and adding nothing: a nought, which is not the same as no answer.
    expect(railDelayFrames('bassPunch', listed, MINIMUM)).toBe(0);
  });

  it('is no answer for a filter the engine does not list, nor before it lists any', () => {
    const listed = latency([{ stage: 'deEsser', frames: 128 }]);
    expect(railDelayFrames('dynamics', listed, MINIMUM)).toBeUndefined();
    expect(railDelayFrames('deEsser', undefined, MINIMUM)).toBeUndefined();
    expect(railDelayFrames('crossfade', listed, MINIMUM)).toBeUndefined();
  });

  it('adds the two stages of the Master', () => {
    const listed = latency([
      { stage: 'headroom', frames: 96 },
      { stage: 'master', frames: 4 },
    ]);
    expect(railDelayFrames('master', listed, MINIMUM)).toBe(100);
  });

  it('says on a layer in Linear the delay the layers share, and only there', () => {
    const listed = latency([
      { stage: 'eqPhase', frames: 8448 },
      { stage: 'headset', frames: 0 },
      { stage: 'curve', frames: 0 },
    ]);
    const curveAlone = { curve: true, headset: false };
    expect(railDelayFrames('curve', listed, curveAlone)).toBe(8448);
    expect(railDelayFrames('headset', listed, curveAlone)).toBe(0);
    // The rack's own Equaliser is another stage, whatever the layers play.
    expect(
      railDelayFrames(
        'eq',
        latency([
          { stage: 'eqPhase', frames: 8448 },
          { stage: 'linearEq', frames: 0 },
        ]),
        curveAlone,
      ),
    ).toBe(0);
  });
});
