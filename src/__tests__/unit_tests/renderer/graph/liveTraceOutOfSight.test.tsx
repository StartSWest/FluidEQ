/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The graph's live canvas lets its pixels go while it is out of sight.
 *
 * The amp keeps the full window's page mounted and hidden, and the canvas kept
 * its backing store at the full window's size there: 21 MB in the window and
 * four 5 MB copies in the graphics process on Ivan's screen (2026-11-30), for
 * a plot nobody could see. Each frame sizes the store before it draws, so a
 * canvas seen again is put back by its first frame.
 */

import { act, render } from '@testing-library/react';

jest.mock('renderer/audio/LiveAudioContext', () => ({
  ...jest.requireActual('renderer/audio/LiveAudioContext'),
  useLiveAudioFrame: () => ({ points: [], graphPoints: [], waveform: [] }),
  useLiveAudioControl: () => ({ isPaused: false }),
  useAnalysisTap: () => undefined,
}));

// eslint-disable-next-line import/first
import LiveTraceCanvas from 'renderer/graph/LiveTraceCanvas';

type TReport = (entries: { isIntersecting: boolean }[]) => void;

/** Every observer made, with what it was told to report to. */
const observers: { report: TReport; watched: Element[] }[] = [];
const realObserver = globalThis.IntersectionObserver;

beforeAll(() => {
  Object.assign(globalThis, {
    // Called with `new`; the object it returns is the observer.
    IntersectionObserver: function Observer(report: TReport) {
      const entry = { report, watched: [] as Element[] };
      observers.push(entry);
      return {
        observe: (element: Element) => {
          entry.watched.push(element);
        },
        unobserve: () => undefined,
        disconnect: () => undefined,
        takeRecords: () => [],
      };
    },
  });
});

afterAll(() => {
  Object.assign(globalThis, { IntersectionObserver: realObserver });
});

/** A d3 scale is only ever asked for its range here. */
const scale = (from: number, to: number) =>
  Object.assign(() => 0, { range: () => [from, to] });

const drawn = () => {
  observers.length = 0;
  const view = render(
    <LiveTraceCanvas
      curves={[{ colour: 'currentColor', opacity: 1 }]}
      xScale={scale(0, 300) as never}
      yScale={scale(200, 0) as never}
      width={300}
      height={200}
      offsetLeft={0}
      offsetTop={0}
      isForeground
    />,
  );
  const canvas = view.container.querySelector('canvas.chart-live-canvas');
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error('the live canvas was not drawn');
  }
  const watcher = observers.find((one) => one.watched.includes(canvas));
  if (!watcher) {
    throw new Error('nothing watches the live canvas');
  }
  // A store at the full window's size, as the amp found it.
  canvas.width = 2096;
  canvas.height = 646;
  return { canvas, watcher, unmount: view.unmount };
};

describe("the graph's live canvas out of sight", () => {
  it('gives its pixels back once nothing of it can be seen', () => {
    const { canvas, watcher, unmount } = drawn();
    act(() => watcher.report([{ isIntersecting: false }]));
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    unmount();
  });

  it('keeps them while any of it is on screen', () => {
    // The control: seen, the store is the drawing and stays as it is.
    const { canvas, watcher, unmount } = drawn();
    act(() => watcher.report([{ isIntersecting: true }]));
    expect(canvas.width).toBe(2096);
    expect(canvas.height).toBe(646);
    unmount();
  });
});
