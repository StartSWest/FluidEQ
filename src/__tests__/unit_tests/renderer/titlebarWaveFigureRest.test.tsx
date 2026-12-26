/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A worn theme's figure in the title bar's own frame loop: it draws while
 * there is sound, stops asking for frames once the silence has settled, and
 * starts again with the first sound. The bar is on screen all day, so a figure
 * that never came to rest would keep the computer working for nothing.
 */

import { act, render } from '@testing-library/react';
import { WAVE_FIGURES, readWaveFigure } from 'common/waveFigure';
import type { IWaveFigure, TWaveFigureName } from 'common/waveFigure';
import type { ILiveFrame } from 'renderer/graph/liveFrameReader';
import {
  SILENT_WAVEFORM,
  WAVEFORM_POINT_COUNT,
} from 'renderer/graph/liveSpectrumFrames';
import WaveformVisualizer, {
  RECORDER_INTRODUCED_KEY,
} from 'renderer/WaveformVisualizer';

const RATE = 48_000;
const mockAudio = {
  frame: { isClipping: false, points: [], waveform: [] as number[] },
  /** How loud the capture is now; at rest it hands over no frame at all. */
  loud: 0 as number | 'at rest',
};
const readFrame = (): ILiveFrame | undefined => {
  const { loud } = mockAudio;
  if (loud === 'at rest') {
    return undefined;
  }
  const at = performance.now();
  const samples = Float32Array.from(
    { length: 2048 },
    (_, index) =>
      loud * Math.sin(2 * Math.PI * 220 * (at / 1000 + (index - 2048) / RATE)),
  );
  return {
    points: [],
    graphPoints: [],
    waveform: [],
    audioMs: at,
    channelPeaks: [loud, loud],
    channelSamples: [samples, samples],
    sampleRate: RATE,
  };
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
    readFrame,
  }),
  useLiveAudioCapture: () => undefined,
}));

jest.mock('renderer/shell/wavePreset/WavePresetPlate', () => ({
  __esModule: true,
  default: () => null,
}));

const mockWorn: { figure?: IWaveFigure } = {};
const mockInks = { stops: [{ colour: '#1e3c90', at: 0 }] };
jest.mock('renderer/store/wornInstruments', () => ({
  wearInstrument: jest.fn(),
  useWornInstrumentRecipes: () => ({
    wave: {
      id: 'wave-of-a-theme',
      recipe: {
        style: 'fluid',
        dark: mockInks,
        light: mockInks,
        glow: 0,
        figure: mockWorn.figure,
      },
      names: { en: 'A wave' },
      pictures: {},
    },
  }),
}));

/** How many frames the canvas was cleared for. */
let drawn = 0;
const anything = (): object =>
  new Proxy(
    {},
    {
      get: (_, name) =>
        name === 'data'
          ? new Uint8ClampedArray(4096)
          : (): object => anything(),
      set: () => true,
    },
  );
const context = new Proxy(
  {
    clearRect: () => {
      drawn += 1;
    },
  } as Record<string | symbol, unknown>,
  {
    get: (target, name) => target[name] ?? (() => anything()),
    set: () => true,
  },
);

const advance = (ms: number) =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });
/** The frames drawn in a stretch of time. */
const drawnIn = (ms: number) => {
  const before = drawn;
  advance(ms);
  return drawn - before;
};

let realResizeObserver: unknown;
beforeEach(() => {
  jest.useFakeTimers();
  drawn = 0;
  window.localStorage.clear();
  window.localStorage.setItem(RECORDER_INTRODUCED_KEY, 'true');
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D);
  realResizeObserver = globalThis.ResizeObserver;
  Object.assign(globalThis, {
    ResizeObserver: jest.fn((report: (entries: object[]) => void) => ({
      observe: () => report([{ contentRect: { width: 180, height: 69 } }]),
      unobserve: () => undefined,
      disconnect: () => undefined,
    })),
    Path2D: function Path2D() {
      return anything();
    },
  });
});

afterEach(() => {
  Object.assign(globalThis, { ResizeObserver: realResizeObserver });
  Reflect.deleteProperty(globalThis, 'Path2D');
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const COLOURS = [
  '#111111',
  '#222222',
  '#333333',
  '#444444',
  '#555555',
  '#666666',
];
const wear = (figure: TWaveFigureName) => {
  mockWorn.figure = [3, 4, 5, 6]
    .map((count) => COLOURS.slice(0, count))
    .map((some) => readWaveFigure({ figure, dark: some, light: some }))
    .find((read) => read !== undefined);
};

describe.each(WAVE_FIGURES)("%s, a theme's wave", (figure) => {
  it.each([
    ['silent samples', 0],
    ['no samples', 'at rest'],
  ] as const)('stops drawing in a silence of %s', (_, silence) => {
    wear(figure);
    mockAudio.loud = 0.5;
    mockAudio.frame = {
      ...mockAudio.frame,
      waveform: Array.from({ length: WAVEFORM_POINT_COUNT }, () => 0.5),
    };
    const view = render(<WaveformVisualizer />);
    // The control: with sound it draws all the while.
    expect(drawnIn(1000)).toBeGreaterThan(20);

    mockAudio.loud = silence;
    mockAudio.frame = { ...mockAudio.frame, waveform: SILENT_WAVEFORM };
    view.rerender(<WaveformVisualizer />);
    // The pane holds three and a half seconds of song, and the level's figure
    // steps down for a few more.
    advance(12_000);
    expect(drawnIn(5000)).toBe(0);

    mockAudio.loud = 0.5;
    mockAudio.frame = {
      ...mockAudio.frame,
      waveform: Array.from({ length: WAVEFORM_POINT_COUNT }, () => 0.5),
    };
    view.rerender(<WaveformVisualizer />);
    expect(drawnIn(1000)).toBeGreaterThan(20);
  });
});
