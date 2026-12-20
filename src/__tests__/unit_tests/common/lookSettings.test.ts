/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { ANALYSIS_STYLES } from 'common/graphAnalysis';
import { lookSettingsOf, printsLookTexture } from 'common/lookSettings';

describe('which settings a form reads', () => {
  it('gives a body Filled, and its texture only while filled (the control)', () => {
    expect(lookSettingsOf('bars').drawnAs).toBe(true);
    expect(printsLookTexture('bars', true)).toBe(true);
    expect(printsLookTexture('bars', false)).toBe(false);
  });

  it('prints the spectrogram’s texture whatever an older look saved as Filled', () => {
    expect(lookSettingsOf('spectrogram').drawnAs).toBe(false);
    expect(printsLookTexture('spectrogram', false)).toBe(true);
    expect(printsLookTexture('spectrogram', true)).toBe(true);
  });

  it('gives a form of marks its weight and no texture', () => {
    const hatch = lookSettingsOf('hatch');
    expect(hatch).toMatchObject({ drawnAs: false, fill: false, weight: true });
    expect(printsLookTexture('hatch', true)).toBe(false);
  });

  it('offers Lit peaks to no measuring view, and to every other form', () => {
    ANALYSIS_STYLES.forEach((style) =>
      expect([style, lookSettingsOf(style).litPeaks]).toEqual([style, false]),
    );
    expect(lookSettingsOf('bars').litPeaks).toBe(true);
  });
});
