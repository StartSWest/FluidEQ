/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The window is drawn smaller on a small screen and its words are not
 * (Ivan, 2026-12-10: "we want proper font size, so it's standard").
 */

import fitTypeToScreen from '../../../renderer/utils/screenText';
import { screenScaleFor } from '../../../common/screenScale';

const root = document.documentElement;
const onScreen = (width: number) =>
  jest.spyOn(window.screen, 'width', 'get').mockReturnValue(width);

afterEach(() => {
  jest.restoreAllMocks();
  root.removeAttribute('style');
});

it('gives the words back what a small screen takes', () => {
  onScreen(1440);
  fitTypeToScreen('app');
  expect(parseFloat(root.style.fontSize) * screenScaleFor(1440)).toBeCloseTo(
    16,
  );
  expect(root.style.getPropertyValue('--type-floor')).not.toBe('');
});

it('sets nothing on a 2K screen, and clears what a small one set', () => {
  onScreen(1707);
  fitTypeToScreen('app');
  expect(root.getAttribute('style') ?? '').toBe('');
  onScreen(1440);
  fitTypeToScreen('app');
  onScreen(2560);
  fitTypeToScreen('app');
  expect(root.style.fontSize).toBe('');
  expect(root.style.getPropertyValue('--type-floor')).toBe('');
});

it('leaves the Compact player alone', () => {
  onScreen(1440);
  fitTypeToScreen('player');
  expect(root.style.fontSize).toBe('');
});
