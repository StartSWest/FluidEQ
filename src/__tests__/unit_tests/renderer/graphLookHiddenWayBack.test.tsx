/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The look switched off has a way back on the graph itself (Ivan,
 * 2026-12-15: "not working the graph", "in all", "I can't even choose a
 * viz"). With the wave hidden (Ctrl+W's "curves only") every look is off,
 * and the graph shut its own look picker and took its arrows away, said
 * nothing on the plot, and Ctrl+S typed in any text field walked it there.
 *
 * The real graph and its real settings; only the drawing itself (`Chart`)
 * stands in, keeping what it was handed.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render } from '@testing-library/react';
import { AudioEngineContext } from 'renderer/utils/audioEngineContext';
import {
  getGraphContents,
  getGraphWaveHidden,
  setGraphContents,
  setGraphLook,
  setGraphView,
} from 'renderer/utils/graphStyle';

jest.mock('renderer/utils/trebleDesignApi', () => ({
  getTrebleDesigns: async () => ({ eq: 'precise', curves: 'precise' }),
  setTrebleDesign: jest.fn(),
}));
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('renderer/utils/FluidEqContext'),
  useFluidEqContext: () => ({
    filters: {},
    headphone: undefined,
    nextFilterSelection: () => [],
    isEqDoubleOn: false,
    bypassed: [],
    isAutoPreAmpOn: false,
    isGraphViewOn: true,
    isEngineUsable: true,
    isLoading: false,
    globalError: undefined,
    preAmp: 0,
    convolution: undefined,
    voicing: undefined,
    driver: undefined,
    setGlobalError: jest.fn(),
    setPreAmp: jest.fn(),
    dispatchFilter: jest.fn(),
    selectedFilterIds: [],
    setSelectedFilterIds: jest.fn(),
    hoveredFilterId: '',
    setHoveredFilterId: jest.fn(),
  }),
  useFluidEqLayers: () => ({
    bypassed: [],
    refreshState: jest.fn(() => Promise.resolve()),
    setGlobalError: jest.fn(),
  }),
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  setFrequency: jest.fn(() => Promise.resolve()),
  setGain: jest.fn(() => Promise.resolve()),
  setQuality: jest.fn(() => Promise.resolve()),
  setMainPreAmp: () => Promise.resolve(),
  readKnownAudioDevices: () => Promise.resolve([]),
}));

/** What the graph handed its drawing last. */
const mockChart: { onShowLook?: () => void } = {};
jest.mock('renderer/graph/Chart', () => ({
  __esModule: true,
  default: (props: { onShowLook?: () => void }) => {
    mockChart.onShowLook = props.onShowLook;
    return null;
  },
}));
jest.mock('renderer/audio/LiveAudioContext', () => ({
  ...jest.requireActual('renderer/audio/LiveAudioContext'),
  useLiveAudioFrame: () => ({ points: [], waveform: [], isClipping: false }),
  useLiveAudioFrameSelector: <S,>(
    select: (frame: {
      points: never[];
      waveform: never[];
      isClipping: boolean;
    }) => S,
  ) => select({ points: [], waveform: [], isClipping: false }),
  useLiveAudioFrameListener: () => undefined,
  useLiveAudioControl: () => ({
    error: '',
    isActive: true,
    isPaused: false,
    readFrame: () => undefined,
  }),
  useLiveAudioCapture: () => undefined,
}));
jest.mock('renderer/graph/GraphViewMenu', () => () => null);

// eslint-disable-next-line import/first
import FrequencyResponseChart from 'renderer/graph/FrequencyResponseChart';
// eslint-disable-next-line import/first
import { pressesOf } from '../../utils/letterPresses';

const showGraph = async () => {
  const view = render(
    <AudioEngineContext.Provider value="apo">
      <FrequencyResponseChart />
    </AudioEngineContext.Provider>,
  );
  await act(async () => {
    await Promise.resolve();
  });
  return view;
};

beforeEach(() => {
  setGraphView('normal');
  setGraphLook('analyzer-auto');
  setGraphContents('everything');
  mockChart.onShowLook = undefined;
});

describe('the look switched off, and the way back on the graph', () => {
  it('says so on the plot over "curves only", and its press shows the look', async () => {
    setGraphContents('curves');
    await showGraph();
    const show = mockChart.onShowLook;
    if (!show) {
      throw new Error('the plot was not told the look is hidden');
    }
    act(() => show());
    expect(getGraphWaveHidden()).toBe(false);
    // Shown, the word goes.
    expect(mockChart.onShowLook).toBeUndefined();
  });

  it('says nothing while the look is on', async () => {
    await showGraph();
    expect(mockChart.onShowLook).toBeUndefined();
  });

  // Clean takes every drawing off on purpose, the curves too.
  it('says nothing over Clean', async () => {
    setGraphContents('clean');
    await showGraph();
    expect(mockChart.onShowLook).toBeUndefined();
  });

  it('keeps the look picker and its arrows over "curves only"', async () => {
    setGraphContents('curves');
    const { container } = await showGraph();
    // The look's name at the plot's foot is the picker's trigger.
    const trigger = container.querySelector(
      '.graph-gallery-credit button[aria-haspopup="dialog"]',
    );
    expect(trigger).not.toBeNull();
    expect(trigger).not.toBeDisabled();
    expect(container.querySelectorAll('.graph-gallery-edge').length).toBe(2);
  });

  it('takes Ctrl+S typed in a text field from the browser, and moves nothing', async () => {
    await showGraph();
    const field = document.createElement('input');
    document.body.append(field);
    try {
      const press = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      act(() => {
        field.dispatchEvent(press);
      });
      expect(press.defaultPrevented).toBe(true);
      expect(getGraphContents()).not.toBe('wave');
      expect(getGraphWaveHidden()).toBe(false);
      // The control: the same keys off a field walk the graph a stop back.
      act(() => {
        fireEvent.keyDown(window, { key: 's', ctrlKey: true });
      });
      expect(getGraphContents()).toBe('wave');
    } finally {
      field.remove();
    }
  });
});

/**
 * Ctrl and a letter on the graph, as each keyboard sends it. Chromium's `key`
 * is what the layout types, so Ctrl+W is `ц` with Russian active, and the
 * graph heard nothing until `shortcutLetter`.
 */
describe('the graph’s letters on another keyboard', () => {
  const press = async (init: KeyboardEventInit) => {
    setGraphContents('everything');
    const { unmount } = await showGraph();
    const event = new KeyboardEvent('keydown', {
      ...init,
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    act(() => {
      window.dispatchEvent(event);
    });
    unmount();
    return { isTaken: event.defaultPrevented, shows: getGraphContents() };
  };

  it.each([
    ['w', 'curves'],
    ['s', 'wave'],
  ])('answers Ctrl+%s once on each, with %s', async (letter, shows) => {
    const answers = await pressesOf(letter).reduce<
      Promise<Awaited<ReturnType<typeof press>>[]>
    >(
      async (done, { key, code }) => [
        ...(await done),
        await press({ key, code }),
      ],
      Promise.resolve([]),
    );
    expect(answers).toEqual(
      pressesOf(letter).map(({ isIt }) =>
        isIt
          ? { isTaken: true, shows }
          : { isTaken: false, shows: 'everything' },
      ),
    );
  });
});
