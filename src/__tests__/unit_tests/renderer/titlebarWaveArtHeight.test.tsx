/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A wave pack that draws its own figures (`waveArt.ts`) has the whole stage
 * under the title bar's label row, as the app's own forms have it (Ivan,
 * 2026-12-16, Bauhaus's wave a thin strip with the music playing: "fix the
 * height"). The stage already stands under the row; the row's room was
 * taken off it a second time, and the figures had its last few pixels.
 *
 * The canvas reports 180 x 44, grown by the 10 px bleed on every side, so
 * the pane is 160 x 24 from y 10; the label row's room is 22 px.
 */

import { act, render } from '@testing-library/react';
import type { IChartPointData } from 'renderer/graph/ChartController';
import { WAVEFORM_POINT_COUNT } from 'renderer/graph/liveSpectrumFrames';
import paintWaveArt from 'renderer/waveformArt';
import { WAVEFORM_BLEED } from 'renderer/waveformPaint';
import WaveformVisualizer, {
  RECORDER_INTRODUCED_KEY,
} from 'renderer/WaveformVisualizer';
import type { WaveformStyle } from 'common/waveformStyles';
import type { IWaveFigure } from 'common/waveFigure';

const mockAudio = {
  frame: {
    isClipping: false,
    points: [] as IChartPointData[],
    waveform: Array.from({ length: WAVEFORM_POINT_COUNT }, () => 0.3),
  },
};

jest.mock('renderer/audio/LiveAudioContext', () => ({
  ...jest
    .requireActual<typeof import('../../utils/liveFrameHooks')>(
      '../../utils/liveFrameHooks',
    )
    .liveFrameHooks(() => mockAudio.frame),
  useLiveAudioFrame: () => mockAudio.frame,
  useLiveAudioControl: () => ({
    isActive: true,
    isPaused: false,
    readFrame: () => ({
      points: [],
      graphPoints: [],
      waveform: mockAudio.frame.waveform,
      audioMs: performance.now(),
      channelPeaks: [],
    }),
  }),
  useLiveAudioCapture: () => undefined,
}));

jest.mock('renderer/shell/wavePreset/WavePresetPlate', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('renderer/waveformArt', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockDrawFigure = jest.fn(() => false);
jest.mock('renderer/waveFigureView', () => ({
  createWaveFigureView: () => ({ draw: mockDrawFigure }),
}));

const mockWorn: { style: WaveformStyle; figure?: IWaveFigure } = {
  style: 'blocks',
};
jest.mock('renderer/store/wornInstruments', () => ({
  wearInstrument: jest.fn(),
  useWornInstrumentRecipes: () => ({
    wave: {
      recipe: {
        style: mockWorn.style,
        dark: { stops: [{ colour: '#2a50b0', at: 0 }] },
        light: { stops: [{ colour: '#1e3c90', at: 0 }] },
        glow: 0,
        art: { figures: [] },
        figure: mockWorn.figure,
      },
      names: { en: 'Bauhaus wave' },
      pictures: {},
      pack: 'wave-bauhaus@3',
    },
  }),
}));

const context = new Proxy({} as Record<string | symbol, unknown>, {
  get: (target, property) =>
    property in target
      ? target[property]
      : () => ({ addColorStop: () => undefined }),
  set: (target, property, value) => {
    Reflect.set(target, property, value);
    return true;
  },
});

const SizedResizeObserver = jest.fn(
  (
    report: (
      entries: { contentRect: { width: number; height: number } }[],
    ) => void,
  ) => ({
    observe: () => report([{ contentRect: { width: 180, height: 44 } }]),
    unobserve: () => undefined,
    disconnect: () => undefined,
  }),
);

const LABEL_ROOM = 22;
let realResizeObserver: unknown;

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(paintWaveArt).mockClear();
  mockDrawFigure.mockClear();
  mockWorn.figure = undefined;
  window.localStorage.clear();
  window.localStorage.setItem(RECORDER_INTRODUCED_KEY, 'true');
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  // The label row's room, as the stylesheet gives the meter.
  const real = window.getComputedStyle.bind(window);
  jest.spyOn(window, 'getComputedStyle').mockImplementation((element) => {
    const style = real(element);
    if (!element.classList.contains('waveform-visualizer')) {
      return style;
    }
    return new Proxy(style, {
      get: (target, property) =>
        property === 'getPropertyValue'
          ? (name: string) =>
              name === '--meter-meta-room'
                ? `${LABEL_ROOM}px`
                : target.getPropertyValue(name)
          : Reflect.get(target, property),
    });
  });
  realResizeObserver = globalThis.ResizeObserver;
  Object.assign(globalThis, { ResizeObserver: SizedResizeObserver });
});

afterEach(() => {
  Object.assign(globalThis, { ResizeObserver: realResizeObserver });
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const drawnBox = () => {
  render(<WaveformVisualizer />);
  act(() => {
    jest.advanceTimersByTime(200);
  });
  const { calls } = jest.mocked(paintWaveArt).mock;
  expect(calls.length).toBeGreaterThan(0);
  return calls[calls.length - 1][0].box;
};

describe('a pack’s own wave in the title bar', () => {
  it('fills the stage under the label row, top to bottom', () => {
    mockWorn.style = 'blocks';
    expect(drawnBox()).toEqual({
      x: WAVEFORM_BLEED,
      y: WAVEFORM_BLEED,
      width: 160,
      height: 24,
    });
  });

  it('starts under the label row where its stage runs full height', () => {
    // A form drawn over a ground of its own runs its stage to the top
    // (`FULL_HEIGHT_STYLES`): there the figures start under the row.
    mockWorn.style = 'dots';
    const box = drawnBox();
    expect(box.y).toBe(WAVEFORM_BLEED + LABEL_ROOM - 2);
    expect(box.y + box.height).toBe(WAVEFORM_BLEED + 24);
  });

  it('gives a figure the whole pane, and draws nothing else in it', () => {
    mockWorn.style = 'blocks';
    mockWorn.figure = {
      figure: 'curve',
      dark: ['#111111', '#222222', '#333333'],
      light: ['#111111', '#222222', '#333333'],
    };
    const { container } = render(<WaveformVisualizer />);
    act(() => {
      jest.advanceTimersByTime(200);
    });
    expect(mockDrawFigure).toHaveBeenLastCalledWith(
      expect.objectContaining({
        recipe: mockWorn.figure,
        box: {
          x: WAVEFORM_BLEED,
          y: WAVEFORM_BLEED,
          width: 160,
          height: 24,
        },
      }),
    );
    expect(
      container.querySelector('.waveform-visualizer.is-full-height'),
    ).not.toBeNull();
    expect(paintWaveArt).not.toHaveBeenCalled();
  });
});
