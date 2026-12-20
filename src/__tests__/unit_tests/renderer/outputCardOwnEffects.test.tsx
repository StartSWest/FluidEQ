/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The own-effects switch where it lives: inside the Output card, over the
 * window's real engine status store.
 *
 * The switch's own cases (`OutputOwnEffects.test.tsx`) replace that store,
 * so they could not see what this file holds: that the card is handed the
 * output on it, and that opening the card asks main nothing. It did ask —
 * the switch used the hook that asks on every mount, and the card mounts
 * each time the Sound pane opens, so every opening ran the setup helper for
 * an answer the window had held since launch.
 */

import '@testing-library/jest-dom';
import { act, render, screen, waitFor } from '@testing-library/react';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';
import {
  FLUID_ENGINE_CLSID,
  type IAudioEngineStatus,
  type IOwnEffect,
} from 'common/audioEngine';
import en from 'common/i18n/en';
import DeviceProfiles from 'renderer/DeviceProfiles';
import { FluidEqProviderWrapper } from 'renderer/utils/FluidEqContext';
import { getAudioEngineStatus } from 'renderer/utils/audioEngineApi';
import { notifyAudioEngineChanged } from 'renderer/utils/audioEngineEvents';
import {
  getAudioDevices,
  getDeviceProfileSettings,
} from 'renderer/utils/equalizerApi';
import {
  refreshAudioEngineStatus,
  resetAudioEngineStatus,
} from 'renderer/utils/useAudioEngineStatus';

jest.mock('renderer/utils/equalizerApi', () => {
  const readDevices = jest.fn();
  return {
    getAudioDevices: readDevices,
    readKnownAudioDevices: () => readDevices(),
    getDeviceProfileSettings: jest.fn(),
    setDefaultAudioDevice: jest.fn(),
    subscribeAudioDevices: () => () => undefined,
  };
});
jest.mock('renderer/utils/audioEngineApi', () => ({
  ...jest.requireActual<object>('renderer/utils/audioEngineApi'),
  getAudioEngineStatus: jest.fn(),
}));

const HEADSET = '{6C0D3E8E-7C57-4C1A-9E32-5F2B7A4C11D0}';
const OURS: IOwnEffect = { clsid: FLUID_ENGINE_CLSID, name: 'FluidEQ Engine' };
const THX: IOwnEffect = {
  clsid: '{11111111-2222-3333-4444-555555555555}',
  name: 'THX Spatial Audio',
  maker: 'Razer Inc.',
};

const headset = {
  id: 'headset',
  name: 'Gaming Headset',
  guid: HEADSET,
  isDefault: true,
  isActive: true,
  isFluidEngineAttached: true,
  effectsEnabled: true,
};

/** Main's reading of the headset, with `runs` on it beside the engine. */
const reading = (...runs: IOwnEffect[]): IAudioEngineStatus => ({
  engine: 'fluid',
  apo: { installed: false },
  fluid: {
    installed: true,
    outputOwnEffects: true,
    endpoints: [
      {
        guid: HEADSET,
        attached: true,
        backupExists: true,
        runs: [...runs, OURS],
      },
    ],
  },
  fluidSupported: true,
  fluidUpdateReady: false,
});

const card = () => (
  <FluidEqProviderWrapper value={defaultFluidEqContext}>
    <DeviceProfiles
      engine="fluid"
      onConfigureApo={jest.fn()}
      onAttachFluidEngine={jest.fn()}
    >
      <div data-testid="profiles" />
    </DeviceProfiles>
  </FluidEqProviderWrapper>
);

const theSwitch = () =>
  screen.queryByRole('checkbox', { name: en['output.own.title'] });

beforeEach(() => {
  resetAudioEngineStatus();
  jest.mocked(getAudioEngineStatus).mockReset();
  jest.mocked(getAudioDevices).mockResolvedValue([headset]);
  jest.mocked(getDeviceProfileSettings).mockResolvedValue({
    version: 1,
    assignments: {},
  });
});

describe("the Output card's own-effects switch, in the card", () => {
  it('shows the output on the card from what the window holds, and asks main nothing by opening', async () => {
    jest.mocked(getAudioEngineStatus).mockResolvedValue(reading(THX));
    // The shell's one question, asked at launch.
    await act(() => refreshAudioEngineStatus());
    expect(getAudioEngineStatus).toHaveBeenCalledTimes(1);

    const first = render(card());
    expect(await screen.findByText('THX Spatial Audio')).toBeInTheDocument();
    expect(theSwitch()).toBeChecked();
    // The Sound pane closed and opened again.
    first.unmount();
    render(card());
    expect(await screen.findByText('THX Spatial Audio')).toBeInTheDocument();
    expect(getAudioEngineStatus).toHaveBeenCalledTimes(1);

    // Control: the count sees a question when one is asked, and the card
    // follows its answer — the same output with nothing of its maker's left.
    jest.mocked(getAudioEngineStatus).mockResolvedValue(reading());
    await act(async () => {
      notifyAudioEngineChanged();
    });
    expect(getAudioEngineStatus).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(theSwitch()).not.toBeInTheDocument());
  });

  it("names Windows' spatial sound on the output on the card, with or without the switch", async () => {
    // Many headsets' effect is this and nothing in an effect list, so it is
    // said from the output list alone: here the window holds no reading of
    // the engine at all, and the switch is not there.
    const withAtmos = {
      ...headset,
      spatialSound: '{1459AC38-3875-49BF-BB59-0FE80F4D395D}',
      spatialSoundName: 'DolbyAtmosForHeadphones',
    };
    jest.mocked(getAudioDevices).mockResolvedValue([withAtmos]);
    const first = render(card());
    expect(
      await screen.findByText('Dolby Atmos for Headphones'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: en['output.spatial.title'] }),
    ).toBeInTheDocument();
    expect(theSwitch()).not.toBeInTheDocument();
    expect(getAudioEngineStatus).not.toHaveBeenCalled();

    // Under the switch too, once there is one.
    jest.mocked(getAudioEngineStatus).mockResolvedValue(reading(THX));
    await act(() => refreshAudioEngineStatus());
    expect(theSwitch()).toBeChecked();
    expect(screen.getByText('Dolby Atmos for Headphones')).toBeInTheDocument();
    first.unmount();

    // Control: the same output with the format off says nothing of it.
    jest
      .mocked(getAudioDevices)
      .mockResolvedValue([{ ...withAtmos, spatialSound: '' }]);
    render(card());
    expect(await screen.findByText('THX Spatial Audio')).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: en['output.spatial.title'] }),
    ).not.toBeInTheDocument();
  });

  it('stays away until the window has a reading at all', async () => {
    render(card());
    expect(await screen.findByText('Gaming Headset')).toBeInTheDocument();
    expect(theSwitch()).not.toBeInTheDocument();
    expect(getAudioEngineStatus).not.toHaveBeenCalled();

    // Control: the same card once the reading is in.
    jest.mocked(getAudioEngineStatus).mockResolvedValue(reading(THX));
    await act(() => refreshAudioEngineStatus());
    expect(theSwitch()).toBeChecked();
  });
});
