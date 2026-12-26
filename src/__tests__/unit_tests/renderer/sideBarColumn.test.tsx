/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The left column asks for the drawing its own knob and meter came with, not
 * for the worn theme's (`wornDrawings.ts`): with either of them changed the
 * theme still has a column, and FluidEQ's own is the one that shows them.
 */

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import {
  setWornDevices,
  type IDeviceSource,
  type TDeviceSlot,
} from 'renderer/device/wornDevices';
import SideBar from 'renderer/SideBar';

jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqContext: () => ({
    isAutoPreAmpOn: false,
    isLoading: false,
    preAmp: 0,
    setGlobalError: jest.fn(),
    setPreAmp: jest.fn(),
  }),
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('renderer/utils/audioEngineContext', () => ({
  useCurrentEngine: () => 'apo',
}));
jest.mock('renderer/utils/enginePreamp', () => ({
  useEnginePreamp: () => undefined,
  useEnginePreampReader: () => undefined,
}));
jest.mock('renderer/components/SideBarEngine', () => () => null);
jest.mock('renderer/components/SideBarPunch', () => () => null);
jest.mock('renderer/components/AutoPreAmpEnablerSwitch', () => () => null);
jest.mock('renderer/components/SideBarDevice', () => () => (
  <div data-testid="drawn-column" />
));
jest.mock('renderer/graph/OutputLevelMeter', () => () => (
  <div data-testid="own-meter" />
));

const source: IDeviceSource = {
  key: 'blueprint@1',
  pieces: new Set(['front-column']),
  read: async () => ({ code: '', pictures: {} }),
};

const wearIn = async (slot: TDeviceSlot) => {
  render(<SideBar showGraphToggle={false} onAskAboutEngine={jest.fn()} />);
  await act(async () => setWornDevices(slot, source));
};

afterEach(() => {
  act(() => {
    setWornDevices('column', undefined);
    setWornDevices('theme', undefined);
  });
});

describe('the left column', () => {
  it('is the drawing its knob and its meter came with', async () => {
    await wearIn('column');
    expect(screen.getByTestId('drawn-column')).toBeInTheDocument();
    expect(screen.queryByTestId('own-meter')).toBeNull();
  });

  it('is FluidEQ’s own while the theme has one and they are not its', async () => {
    await wearIn('theme');
    expect(screen.queryByTestId('drawn-column')).toBeNull();
    expect(screen.getByTestId('own-meter')).toBeInTheDocument();
  });
});
