/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, render } from '@testing-library/react';
import RainbowSource from 'renderer/components/RainbowSource';
import SceneTint from 'renderer/components/SceneTint';
import { wearOwnColoursNow } from 'renderer/utils/ownWindowNow';
import { setWindowTintColour } from 'renderer/utils/windowTint';

/**
 * A theme's tint and the stops made from it go on in the theme's own step.
 * Painted by React after it, each restyled the whole window once more.
 */

let mockLookId = 'look:signal';
jest.mock('renderer/utils/graphStyle', () => ({
  ...jest.requireActual<object>('renderer/utils/graphStyle'),
  useSelectedLookId: () => mockLookId,
}));

const { style } = document.documentElement;
const accent = () => style.getPropertyValue('--accent').trim();

const mountWindow = () =>
  render(
    <>
      <SceneTint />
      <RainbowSource />
    </>,
  );

/** What React writes on the root for a new Tint, after `step` ran with it. */
const writtenByReact = (colour: string, hue: number, step: () => void) => {
  let writes: jest.SpyInstance | undefined;
  let inStep = '';
  act(() => {
    setWindowTintColour(colour, hue);
    step();
    inStep = accent();
    writes = jest.spyOn(style, 'setProperty');
  });
  const count = writes?.mock.calls.length ?? -1;
  writes?.mockRestore();
  return { count, inStep, after: accent() };
};

describe('the window’s own colours', () => {
  beforeEach(() => {
    mockLookId = 'look:signal';
  });

  it('are painted by React when nobody asks for them', () => {
    mountWindow();
    const { count, inStep, after } = writtenByReact('#c0803c', 40, () => {});
    expect(count).toBeGreaterThan(0);
    expect(after).not.toBe(inStep);
  });

  it('are on in the step that asks, and React has nothing left to paint', () => {
    mountWindow();
    const { count, inStep, after } = writtenByReact(
      '#3c80c0',
      250,
      wearOwnColoursNow,
    );
    expect(count).toBe(0);
    expect(after).toBe(inStep);
  });

  it('are not put on over a scene’s: only the two know what it lends', () => {
    mountWindow().unmount();
    mockLookId = 'premium:forest';
    mountWindow();
    const before = accent();
    const { inStep } = writtenByReact('#40a060', 150, wearOwnColoursNow);
    expect(inStep).toBe(before);
  });
});
