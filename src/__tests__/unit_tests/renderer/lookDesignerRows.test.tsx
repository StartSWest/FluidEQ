/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The style editor shows the settings a form reads and no others (Ivan,
 * 2026-12-08: "if no room for striked lets not show those options, hide
 * those options if not used", "same for other options that are not for that
 * standard viz"). Rows used to stay on screen greyed out, or live and doing
 * nothing; each case here sits beside a form that does read the row.
 */

import { fireEvent, render, screen } from '@testing-library/react';
import en from 'common/i18n/en';
import type { GraphStyle } from 'common/graphStyles';
import { createDraftLook } from 'common/customLooks';
import LookDesigner from '../../../renderer/components/LookDesigner';
import { saveCustomLook } from '../../../renderer/utils/customLooks';
import { setGraphLook } from '../../../renderer/utils/graphStyle';

jest.mock('../../../renderer/graph/textureUpload', () => {
  class TextureError extends Error {
    readonly reason = 'unreadable';
  }
  return { TextureError, tileFromFile: jest.fn() };
});

const openOn = (style: GraphStyle, filled?: boolean) => {
  const mine = createDraftLook(style, 'rainbow', 'Mine');
  saveCustomLook(
    filled === undefined
      ? mine
      : { ...mine, tuning: { ...mine.tuning, filled } },
  );
  setGraphLook(mine.id);
  return render(<LookDesigner onClose={jest.fn()} />);
};

const shows = (key: keyof typeof en) => screen.queryByText(en[key]) !== null;

beforeEach(() => window.localStorage.clear());

describe('the style editor’s rows', () => {
  it('shows bars every row they read (the control)', () => {
    openOn('bars', true);
    expect(shows('look.pieces')).toBe(true);
    expect(shows('look.gap')).toBe(true);
    expect(shows('look.drawnAs')).toBe(true);
    expect(shows('look.fill')).toBe(true);
    expect(shows('look.textureStyle')).toBe(true);
    expect(shows('look.glow')).toBe(true);
    expect(shows('look.channels')).toBe(true);
    expect(shows('look.litPeaks')).toBe(true);
    // Filled: the weight is the stroked figure's, so it waits for that.
    expect(shows('look.weight')).toBe(false);
  });

  it('shows the spectrogram its fill, its texture and its channels, and nothing it ignores', () => {
    // Saved stroked, as an older look may be: a raster has no Filled to
    // choose, and must not lose its texture to it.
    openOn('spectrogram', false);
    expect(shows('look.fill')).toBe(true);
    expect(shows('look.textureStyle')).toBe(true);
    expect(shows('look.channels')).toBe(true);
    expect(shows('look.drawnAs')).toBe(false);
    expect(shows('look.weight')).toBe(false);
    expect(shows('look.pieces')).toBe(false);
    expect(shows('look.gap')).toBe(false);
    expect(shows('look.glow')).toBe(false);
    expect(shows('look.litPeaks')).toBe(false);
  });

  it('leaves Channels off the phase view, which draws one reading of the pair', () => {
    openOn('phase');
    expect(shows('look.channels')).toBe(false);
    expect(shows('look.weight')).toBe(true);
    expect(shows('look.textureStyle')).toBe(false);
  });

  it('shows the border’s weight only while there is a border', () => {
    openOn('bars', true);
    expect(shows('look.borderWeight')).toBe(false);
    fireEvent.click(
      screen.getByRole('checkbox', { name: en['look.rainbowBorder'] }),
    );
    expect(shows('look.borderWeight')).toBe(true);
  });
});
