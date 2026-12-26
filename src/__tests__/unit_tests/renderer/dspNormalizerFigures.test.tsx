/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Normalizer's figures under the FluidEQ Engine arrive with every host
 * frame, twenty-three a second, as a new meter object each time — and the
 * stats row read it whole, so it redrew with each frame whether or not any
 * tenth of a decibel it shows had moved. Now the readings' loop writes each of
 * them, one figure for a quarter of a second (`steadyReading.ts`; Ivan,
 * 2026-12-23: "smooth and steady, in all filters"), and nothing renders. The
 * control beside each null: a figure that does move is said within its quarter.
 *
 * Frames are run by hand, as in `dspLiveDisplays.test.tsx`.
 */

import '@testing-library/jest-dom';
import { Profiler } from 'react';
import { act, render, screen } from '@testing-library/react';
import { DspNormalizerStats } from 'renderer/dsp/DspNormalizerReadouts';
import {
  clearDspAnalysers,
  IDspNormalizerMeter,
  setDspAnalyser,
  setDspNormalizerMeter,
} from 'renderer/dsp/store';

const frame = (
  overrides: Partial<IDspNormalizerMeter> = {},
): IDspNormalizerMeter => ({
  inputTruePeakDb: -3.2,
  inputLufs: -14.1,
  outputLufs: -16.4,
  levelState: 1,
  inputPeaks: [0.5, 0.5],
  outputPeaks: [0.4, 0.4],
  appliedGainDb: -2.3,
  ...overrides,
});

const showStats = () => {
  let renders = 0;
  render(
    <Profiler
      id="stats"
      onRender={() => {
        renders += 1;
      }}
    >
      <DspNormalizerStats isLive analysis={undefined} />
    </Profiler>,
  );
  return () => renders;
};

const pending = new Map<number, FrameRequestCallback>();
let nextHandle = 1;
let at = 0;

const runFrame = () => {
  at += 1000 / 60;
  const due = [...pending.values()];
  pending.clear();
  act(() => due.forEach((callback) => callback(at)));
};

/** The frames of a display for as long as a figure stands, and one more. */
const runQuarter = () => Array.from({ length: 17 }).forEach(runFrame);

beforeEach(() => {
  pending.clear();
  jest.spyOn(performance, 'now').mockImplementation(() => at);
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    const handle = nextHandle;
    nextHandle += 1;
    pending.set(handle, callback);
    return handle;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((handle) => {
    pending.delete(handle);
  });
  act(() => {
    // The engine is there: its readings are what the loop turns for.
    setDspAnalyser('master', {
      frequencyBinCount: 1_024,
      getFloatFrequencyData: (target: Float32Array) => target.fill(-90),
    });
    setDspNormalizerMeter(frame());
  });
});

afterEach(() => {
  act(() => clearDspAnalysers());
  jest.restoreAllMocks();
});

it('shows the foreground target reference separately from whole-track integrated loudness', () => {
  render(
    <DspNormalizerStats
      isLive={false}
      analysis={{
        version: 3,
        integratedLufs: -22,
        maxShortTermLufs: -18,
        truePeakDbtp: -3,
      }}
    />,
  );
  expect(
    screen.getByText('Foreground loudness').parentElement,
  ).toHaveTextContent('-18.0 LUFS');
  expect(
    screen.getByText('Integrated loudness').parentElement,
  ).toHaveTextContent('-22.0 LUFS');
});

it('draws nothing for a host frame that moved none of its figures', () => {
  const renders = showStats();
  const before = renders();

  // The bars move with every frame; the figures below them did not.
  act(() =>
    setDspNormalizerMeter(
      frame({ inputPeaks: [0.6, 0.55], outputPeaks: [0.45, 0.42] }),
    ),
  );
  // A change under the tenth of a decibel each figure shows.
  act(() => setDspNormalizerMeter(frame({ appliedGainDb: -2.31 })));
  runQuarter();

  expect(renders()).toBe(before);
  expect(screen.getByText('-2.3 dB')).toBeInTheDocument();
});

it('says a figure that did move within a quarter of a second, and renders nothing', () => {
  const renders = showStats();
  runQuarter();
  const before = renders();

  act(() => setDspNormalizerMeter(frame({ appliedGainDb: -4.8 })));
  // Not rewritten with every frame: the figure still stands.
  expect(screen.getByText('-2.3 dB')).toBeInTheDocument();
  runQuarter();
  runQuarter();

  expect(renders()).toBe(before);
  expect(screen.getByText('-4.8 dB')).toBeInTheDocument();
  expect(screen.getByText('-3.2 dBTP')).toBeInTheDocument();
});

it('labels the measured input and output loudness separately', () => {
  showStats();
  expect(
    screen.getByText('Input loudness (3 s)').parentElement,
  ).toHaveTextContent('-14.1 LUFS');
  expect(
    screen.getByText('Output loudness (3 s)').parentElement,
  ).toHaveTextContent('-16.4 LUFS');
});

it('updates output loudness independently of input loudness and gain', () => {
  showStats();
  runQuarter();
  act(() => setDspNormalizerMeter(frame({ outputLufs: -18.2 })));
  runQuarter();
  runQuarter();
  expect(screen.getByText('-18.2 LUFS')).toBeInTheDocument();
  expect(screen.getByText('-14.1 LUFS')).toBeInTheDocument();
  expect(screen.getByText('-2.3 dB')).toBeInTheDocument();
});

it('does not invent output LUFS for an older engine or an incomplete window', () => {
  act(() => setDspNormalizerMeter(frame({ outputLufs: undefined })));
  showStats();
  expect(
    screen.getByText('Output loudness (3 s)').parentElement,
  ).toHaveTextContent('—');
  act(() =>
    setDspNormalizerMeter(frame({ inputLufs: -120, outputLufs: -120 })),
  );
  runQuarter();
  runQuarter();
  expect(screen.queryByText('-120.0 LUFS')).not.toBeInTheDocument();
  expect(
    screen.getByText('Input loudness (3 s)').parentElement,
  ).toHaveTextContent('—');
});
