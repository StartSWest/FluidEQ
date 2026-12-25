/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The second meter, under the sound panel's cards (Ivan, 2026-12-24): the
 * window with no theme has it, and a theme that draws nothing there; a theme's
 * own drawing is never doubled, not even while it is on its way.
 */

import { render } from '@testing-library/react';
import SoundPanelMeter from 'renderer/shell/SoundPanelMeter';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

let mockPiece: unknown;
let mockIsHidden = false;

jest.mock('renderer/device/wornDevices', () => ({
  useWornDevice: (slot: string, piece: string) =>
    slot === 'theme' && piece === 'window-output' ? mockPiece : undefined,
}));
jest.mock('renderer/utils/graphStyle', () => ({
  useGraphMeterHidden: () => mockIsHidden,
}));
jest.mock('renderer/graph/meter/StereoFieldMeter', () => ({
  __esModule: true,
  default: () => <div data-testid="meter" />,
}));

const meters = (isPaneShown = true) =>
  render(
    <SoundPanelMeter isPaneShown={isPaneShown} />,
  ).container.querySelectorAll('[data-testid="meter"]').length;

describe('the meter under the sound panel’s cards', () => {
  beforeEach(() => {
    mockPiece = undefined;
    mockIsHidden = false;
  });

  it('is there with no drawing of a theme’s, and only then', () => {
    expect(meters()).toBe(1);
    mockPiece = 'coming';
    expect(meters()).toBe(0);
    mockPiece = { code: '', pictures: {} };
    expect(meters()).toBe(0);
  });

  it('does nothing while the panel is folded, nor with the meters hidden', () => {
    expect(meters(false)).toBe(0);
    mockIsHidden = true;
    expect(meters()).toBe(0);
  });

  it('takes the room the cards leave, and never makes them scroll', () => {
    const said = (sheet: string, selector: string) => {
      const found = new Map<string, string>();
      styleRules(compileStylesheet(sheet))
        .filter((rule) => rule.selectors.includes(selector))
        .forEach((rule) =>
          rule.declarations.forEach((value, name) => found.set(name, value)),
        );
      return found;
    };
    const column = said('App.scss', '.right-content__scroll');
    const room = said(
      'StereoFieldMeter.scss',
      '.right-content__scroll > .sound-panel-meter',
    );
    expect(column.get('flex-direction')).toBe('column');
    expect(room.get('flex')).toBe('1 1 0');
    expect(room.get('min-height')).toBe('0');
    // The gap before it is given back: with no room it is nothing tall.
    expect(room.get('margin-top')).toBe(`-${column.get('gap')}`);
  });
});
