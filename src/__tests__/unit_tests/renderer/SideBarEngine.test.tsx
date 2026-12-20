/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The line under the side bar's power key: On or Off, and nothing else
 * (Ivan, 2026-12-14: "on the power button show System EQ and below on off").
 * Which engine is on is the tooltip's to say, and the meter's badge's.
 */
import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import SideBarEngine from '../../../renderer/components/SideBarEngine';

let mockEngine: 'fluid' | 'apo' = 'fluid';
let mockIsEnabled = true;

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, string>) =>
      values ? `${key}(${Object.values(values).join(',')})` : key,
  }),
}));
jest.mock('../../../renderer/utils/audioEngineContext', () => ({
  useCurrentEngine: () => mockEngine,
}));
jest.mock('../../../renderer/utils/powerKey', () => ({
  __esModule: true,
  default: () => ({ className: '', layers: null }),
}));
jest.mock('../../../renderer/utils/useEqualizerPower', () => ({
  __esModule: true,
  default: () => ({
    isBlockingError: false,
    isEnabled: mockIsEnabled,
    toggle: jest.fn(async () => undefined),
  }),
}));

const stateLine = (isEngineOnOutput?: boolean) => {
  const { container } = render(
    <SideBarEngine
      isEngineOnOutput={isEngineOnOutput}
      onAskAboutEngine={() => undefined}
    />,
  );
  return container.querySelector('.side-bar__power-state');
};

beforeEach(() => {
  mockEngine = 'fluid';
  mockIsEnabled = true;
});

it.each([
  ['fluid', 'engine.fluid.name'],
  ['apo', 'engine.apo.name'],
] as const)(
  'says On alone under %s, and the engine’s name in the tooltip',
  (engine, name) => {
    mockEngine = engine;
    const line = stateLine(true);
    expect(line?.textContent).toBe('sidebar.state.onShort');
    expect(line?.className).toBe('side-bar__power-state');
    expect(screen.getByRole('button')).toHaveAttribute(
      'title',
      `sidebar.state.on(${name})`,
    );
  },
);

it('says Off while FluidEQ is switched off', () => {
  mockIsEnabled = false;
  const line = stateLine(true);
  expect(line?.textContent).toBe('sidebar.state.off');
  expect(line?.className).toContain('is-off');
});

it('says the engine is not on this output, in red, whatever the switch says', () => {
  const line = stateLine(false);
  expect(line?.textContent).toBe('sidebar.state.notOnOutput');
  expect(line?.className).toContain('is-broken');
  expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
});
