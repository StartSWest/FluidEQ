/* FluidEQ — GPL-3.0-or-later */
import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { getDefaultFilterWithId } from 'common/constants';
import { translate } from 'common/i18n';
import SmartEqEngine from 'renderer/SmartEqEngine';
import {
  measureSource,
  type IMeasurementOptions,
} from 'renderer/audio/smartEqMeasurement';
import AutoEqSmartPart from 'renderer/eq/autoEq/AutoEqSmartPart';
import useAutoEqButton from 'renderer/eq/autoEq/useAutoEqButton';
import type { IBalanceResult } from 'renderer/utils/autoBalanceCapture';
import { setContinuousEq } from 'renderer/utils/continuousEq';
import { setSmartEq as writeSmartEq } from 'renderer/utils/equalizerApi';
import { FluidEqProviderWrapper } from 'renderer/utils/FluidEqContext';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';

/**
 * Smart correction in Auto EQ's panel (2026-11-20): its part starts and
 * stops the measuring. Measure once, a single measurement on a press, stood
 * in the panel's foot until Ivan took it out (2026-12-10). Driven against
 * the real engine, with
 * the measurement itself stood in for, as the toolbar's suite this replaces
 * was.
 */

jest.mock('renderer/audio/smartEqMeasurement', () => ({
  measureSource: jest.fn(),
}));
jest.mock('renderer/audio/nowPlayingIdentity', () => ({
  useNowPlayingIdentity: () => ({ identity: undefined, isPlaying: true }),
}));
jest.mock('renderer/audio/LiveAudioContext', () => ({
  useLiveAudioCapture: () => undefined,
  useLiveAudioFrame: () => ({ graphPoints: [] }),
  useLiveAudioFrameListener: () => undefined,
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  setSmartEq: jest.fn(() => Promise.resolve()),
  playSmartEqStep: jest.fn(() => Promise.resolve()),
}));

const en = (key: Parameters<typeof translate>[1]) => translate('en', key);
const mockMeasureSource = jest.mocked(measureSource);
const measurements: {
  options: IMeasurementOptions;
  fail: (reason: Error) => void;
}[] = [];

/** The panel's Smart correction part. */
const Panel = () => {
  const button = useAutoEqButton();
  return <AutoEqSmartPart button={button} />;
};

const renderPanel = (bypassed: 'smart'[] = []) => {
  const band = { ...getDefaultFilterWithId(), gain: -3 };
  return render(
    <FluidEqProviderWrapper
      value={{
        ...defaultFluidEqContext,
        filters: {},
        bypassed,
      }}
      smartEq={{ filters: { [band.id]: band } }}
    >
      <SmartEqEngine />
      <Panel />
    </FluidEqProviderWrapper>,
  );
};

const smartSwitch = () =>
  screen.getByRole('checkbox', { name: en('autoEq.smart.title') });
const press = async (element: HTMLElement) => {
  await act(async () => {
    fireEvent.click(element);
  });
};

beforeEach(() => {
  setContinuousEq(false);
  jest.clearAllMocks();
  measurements.length = 0;
  mockMeasureSource.mockImplementation((options) => ({
    done: new Promise<IBalanceResult>((_resolve, reject) => {
      measurements.push({ options, fail: reject });
      options.signal?.addEventListener(
        'abort',
        () => reject(new DOMException('Stopped', 'AbortError')),
        { once: true },
      );
    }),
    setSilent: jest.fn(),
    restart: jest.fn(),
    hold: jest.fn(),
  }));
});

afterEach(async () => {
  await act(async () => {
    cleanup();
    setContinuousEq(false);
  });
});

it('measures nothing until asked', () => {
  renderPanel();
  expect(mockMeasureSource).not.toHaveBeenCalled();
  expect(smartSwitch()).not.toBeChecked();
});

it('starts a continuous measurement with Smart correction, stops it, and starts afresh', async () => {
  renderPanel();
  await press(smartSwitch());
  expect(mockMeasureSource).toHaveBeenCalledTimes(1);
  expect(measurements[0].options.isContinuous).toBe(true);

  // Starting writes nothing of its own: nothing is held yet.
  expect(writeSmartEq).not.toHaveBeenCalled();

  await press(smartSwitch());
  expect(measurements[0].options.signal?.aborted).toBe(true);
  // Stopping takes the correction off what is heard (Ivan, 2026-11-20:
  // "when smart correction is turned off, the curves need to disappear
  // too"): one write, of no layer at all.
  expect(writeSmartEq).toHaveBeenCalledTimes(1);
  expect(writeSmartEq).toHaveBeenLastCalledWith(undefined);

  await press(smartSwitch());
  expect(mockMeasureSource).toHaveBeenCalledTimes(2);
  expect(measurements[1].options.signal?.aborted).toBe(false);
  // And starting afresh on a song never held writes nothing more.
  expect(writeSmartEq).toHaveBeenCalledTimes(1);
});

// One way of correcting, Balance (Ivan, 2026-11-27): switched on, the panel
// offers no choice of how, and measures continuously.
it('offers no choice of how it corrects, and measures continuously when on', async () => {
  renderPanel();
  await press(smartSwitch());
  expect(smartSwitch()).toBeChecked();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  const latest = measurements[measurements.length - 1];
  expect(latest?.options.isContinuous).toBe(true);
  expect(latest?.options.signal?.aborted).toBe(false);
});

it('can be switched off while its layer is bypassed', async () => {
  setContinuousEq(true);
  renderPanel(['smart']);
  // Nothing measures over a bypassed layer...
  expect(mockMeasureSource).not.toHaveBeenCalled();
  expect(smartSwitch()).toBeChecked();
  // ...and the switch still turns it off.
  await press(smartSwitch());
  expect(smartSwitch()).not.toBeChecked();
});
