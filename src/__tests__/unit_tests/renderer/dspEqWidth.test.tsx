/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import {
  DSP_DEFAULTS,
  type IEqBandSettings,
  type IEqSettings,
} from 'common/dsp/chain';
import { hzToX, plotW } from 'renderer/dsp/dspEqGraphScale';
import DspEqWidth from 'renderer/dsp/DspEqWidth';

const WIDTH = 900;
const HEIGHT = 300;
const BAND = 7;

let tellSize: () => void = () => {};
beforeAll(() => {
  // jsdom lays nothing out: the sheet is told a size, as a browser would.
  Object.defineProperty(window, 'ResizeObserver', {
    configurable: true,
    // Not an arrow: it is called with `new`.
    value: jest.fn(function sized(hear: (entries: unknown[]) => void) {
      tellSize = () =>
        hear([{ contentRect: { width: WIDTH, height: HEIGHT } }]);
      return { observe: jest.fn(), disconnect: jest.fn() };
    }),
  });
  Object.defineProperty(window, 'PointerEvent', {
    configurable: true,
    value: MouseEvent,
  });
});
afterAll(() => {
  Reflect.deleteProperty(window, 'ResizeObserver');
  Reflect.deleteProperty(window, 'PointerEvent');
});

const equaliser = (over: Partial<IEqBandSettings> = {}, active = BAND) => {
  const patches: Array<Partial<IEqBandSettings>> = [];
  const spies = {
    onCommit: jest.fn(),
    onSelect: jest.fn(),
    onCanvas: jest.fn(),
  };
  const Page = () => {
    const [eq, setEq] = useState<IEqSettings>({
      ...DSP_DEFAULTS.eq,
      bands: DSP_DEFAULTS.eq.bands.map((band, index) =>
        index === BAND ? { ...band, ...over } : band,
      ),
    });
    return (
      <div className="dsp-eq-plot">
        <canvas className="dsp-eq-graph" onPointerDown={spies.onCanvas} />
        <DspEqWidth
          eq={eq}
          sampleRate={48_000}
          matched
          active={active}
          onSelect={spies.onSelect}
          onPatch={(at, next) => {
            patches.push(next);
            setEq((was) => ({
              ...was,
              bands: was.bands.map((band, index) =>
                index === at ? { ...band, ...next } : band,
              ),
            }));
          }}
          onCommit={spies.onCommit}
          onMenu={jest.fn()}
        />
      </div>
    );
  };
  const { container } = render(<Page />);
  act(() => tellSize());
  const grip = (side: 'low' | 'high') => {
    const found = container.querySelector(`[data-side="${side}"]`);
    if (!found) {
      throw new Error(`no ${side} grip`);
    }
    return Object.assign(found, {
      setPointerCapture: jest.fn(),
      releasePointerCapture: jest.fn(),
      hasPointerCapture: jest.fn(() => true),
    });
  };
  const send = (type: string, clientX: number, clientY = 0) =>
    fireEvent(
      grip('high'),
      new MouseEvent(type, { bubbles: true, clientX, clientY }),
    );
  /** Where the drawn stops are, left to right. */
  const stops = () =>
    [
      ...(container
        .querySelector('.graph-width__stops')
        ?.getAttribute('d')
        ?.matchAll(/M([\d.]+),/g) ?? []),
    ].map(([, x]) => Number(x));
  return { patches, stops, send, container, ...spies };
};

it('draws the width of the band in hand on its own graph, and pulls it', () => {
  const { patches, stops, send, onCommit } = equaliser({ quality: 1.41 });
  const { frequency } = DSP_DEFAULTS.eq.bands[BAND];
  const node = hzToX(frequency, WIDTH);
  const [low, high] = stops();
  // The drawing writes the Q: a tooltip would lie on the curve with it.
  expect(screen.getByText('Q 1.41')).toBeInTheDocument();
  expect(screen.getByRole('slider')).not.toHaveAttribute('data-tooltip');
  // Half an octave each way at a Q of 1.41.
  const half = plotW(WIDTH) / Math.log2(1000) / 2;
  expect(high - node).toBeCloseTo(half, 0);
  expect(node - low).toBeCloseTo(half, 0);
  // The control: nothing is pulled by a hand that has taken hold of nothing.
  send('pointermove', 40);
  expect(patches).toEqual([]);

  send('pointerdown', 0);
  send('pointermove', 30);
  expect(patches).toHaveLength(1);
  expect(stops()[1] - high).toBeCloseTo(30, 0);
  expect(low - stops()[0]).toBeCloseTo(30, 0);
  expect(onCommit).not.toHaveBeenCalled();
  send('pointerup', 30);
  expect(onCommit).toHaveBeenCalledTimes(1);
});

it('gives a press upon the next band to its graph when the hand goes down', () => {
  const [own, next] = [BAND, BAND + 1].map(
    (at) => DSP_DEFAULTS.eq.bands[at].frequency,
  );
  // The Q that ends its width on the next band exactly.
  const ratio = next / own;
  const { patches, send, onCanvas, onSelect } = equaliser({
    quality: 1 / (ratio - 1 / ratio),
  });
  send('pointerdown', 10);
  send('pointermove', 11, 30);
  expect(onCanvas).toHaveBeenCalledTimes(1);
  expect(patches).toEqual([]);
  send('pointerdown', 10);
  send('pointerup', 10);
  expect(onSelect).toHaveBeenCalledWith(BAND + 1);
});

it('has nothing to show with no band in hand, and rests with one switched off', () => {
  expect(equaliser({}, -1).container.querySelector('.graph-width')).toBeNull();
  equaliser({ enabled: false });
  const slider = screen.getByRole('slider', { name: 'Quality (Q)' });
  expect(slider).toHaveAttribute('aria-disabled', 'true');
  expect(slider).toHaveAttribute('tabindex', '-1');
});
