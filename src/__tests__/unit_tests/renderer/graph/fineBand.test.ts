/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The finer Analyzer's reading (`fineBand.ts`): the outline the graph draws
 * already, with the lines of the long window left inside it. The windows are
 * made as `AnalyserNode` makes them, a Blackman and its magnitudes over the
 * size, so a pass is the arithmetic being right.
 */

import fftInPlace from '../../../../common/dsp/fft';
import {
  FINE_POINTS,
  createFineBand,
  spreadFiner,
} from '../../../../renderer/graph/fineBand';
import {
  createGraphBandLayout,
  readBandLevels,
} from '../../../../renderer/graph/graphSlices';

const RATE = 48000;
const FAST = 2048;
const LONG = 16384;

type TSignal = (seconds: number) => number;

const tone =
  (hz: number, amplitude: number): TSignal =>
  (seconds) =>
    amplitude * Math.sin(2 * Math.PI * hz * seconds);

const mix =
  (...parts: TSignal[]): TSignal =>
  (seconds) =>
    parts.reduce((total, part) => total + part(seconds), 0);

const analyserDb = (signal: TSignal, size: number): Float32Array => {
  const real = new Float64Array(size);
  const imaginary = new Float64Array(size);
  for (let index = 0; index < size; index += 1) {
    const turn = (2 * Math.PI * index) / size;
    const window = 0.42 - 0.5 * Math.cos(turn) + 0.08 * Math.cos(2 * turn);
    real[index] = window * signal(index / RATE);
  }
  fftInPlace(real, imaginary, false);
  return Float32Array.from({ length: size / 2 }, (_value, bin) =>
    Math.max(
      -160,
      20 * Math.log10(Math.hypot(real[bin], imaginary[bin]) / size + 1e-12),
    ),
  );
};

const readBoth = (signal: TSignal) => {
  const layout = createGraphBandLayout(RATE, FAST, LONG);
  const lowData = analyserDb(signal, LONG);
  const outline = Float64Array.from(
    readBandLevels(layout, analyserDb(signal, FAST), lowData),
  );
  const fine = createFineBand(layout);
  return {
    outline,
    axis: layout.axis,
    fineAxis: fine.axis,
    fine: Float64Array.from(fine.read(outline, lowData)),
  };
};

/** The reading at `hz`, from the point nearest it. */
const at = (axis: readonly number[], levels: Float64Array, hz: number) => {
  let nearest = 0;
  axis.forEach((frequency, index) => {
    if (Math.abs(frequency - hz) < Math.abs(axis[nearest] - hz)) {
      nearest = index;
    }
  });
  return levels[nearest];
};

/** The highest reading between two frequencies. */
const topOf = (
  axis: readonly number[],
  levels: Float64Array,
  from: number,
  to: number,
) =>
  Math.max(
    ...axis.map((hz, index) =>
      hz >= from && hz <= to ? levels[index] : -Infinity,
    ),
  );

describe('the finer Analyzer', () => {
  it('lays 960 points over the span of the ordinary reading', () => {
    const { axis, fineAxis } = readBoth(tone(1000, 0.5));
    expect(fineAxis).toHaveLength(FINE_POINTS);
    expect(fineAxis[0]).toBeCloseTo(axis[0], 6);
    expect(fineAxis[fineAxis.length - 1]).toBeCloseTo(axis[axis.length - 1], 3);
  });

  it.each([440, 1000, 5000, 12000])('keeps a tone of %i Hz as high', (hz) => {
    const { axis, outline, fineAxis, fine } = readBoth(tone(hz, 0.5));
    const span = [hz / 1.03, hz * 1.03] as const;
    expect(
      Math.abs(topOf(fineAxis, fine, ...span) - topOf(axis, outline, ...span)),
    ).toBeLessThan(1);
  });

  it('parts two notes the ordinary reading joins', () => {
    // A quarter of a tone apart, inside one twelfth of an octave.
    const [low, high] = [3000, 3088];
    const between = (low + high) / 2;
    const { axis, outline, fineAxis, fine } = readBoth(
      mix(tone(low, 0.3), tone(high, 0.3)),
    );
    const dip = (points: readonly number[], levels: Float64Array) =>
      Math.min(at(points, levels, low), at(points, levels, high)) -
      at(points, levels, between);
    expect(dip(axis, outline)).toBeLessThan(3);
    expect(dip(fineAxis, fine)).toBeGreaterThan(12);
  });

  it('shows nothing in the bass that the capture cannot tell apart', () => {
    const { axis, outline, fineAxis, fine } = readBoth(
      mix(tone(55, 0.3), tone(82.4, 0.3), tone(110, 0.2)),
    );
    const step = (axis.length - 1) / (FINE_POINTS - 1);
    const off = fineAxis.flatMap((hz, index) => {
      if (hz >= 150) {
        return [];
      }
      const under = Math.min(outline.length - 2, Math.floor(index * step));
      const share = index * step - under;
      const drawn =
        outline[under] + share * (outline[under + 1] - outline[under]);
      return [Math.abs(fine[index] - drawn)];
    });
    expect(off.length).toBeGreaterThan(100);
    expect(Math.max(...off)).toBeLessThan(1e-6);
  });

  it('is never over the outline it is drawn in', () => {
    const { outline, fine } = readBoth(
      mix(tone(700, 0.2), tone(1410, 0.1), tone(4300, 0.1), tone(9100, 0.05)),
    );
    const step = (outline.length - 1) / (FINE_POINTS - 1);
    fine.forEach((level, index) => {
      const under = Math.min(outline.length - 2, Math.floor(index * step));
      expect(level).toBeLessThanOrEqual(
        Math.max(outline[under], outline[under + 1]) + 1e-6,
      );
    });
  });

  it('keeps its size where there is no long window to read', () => {
    const points = Array.from({ length: 320 }, (_value, index) => ({
      x: 10 * 2000 ** (index / 319),
      y: index % 2 ? 10 : -10,
    }));
    const spread = spreadFiner(points);
    expect(spread).toHaveLength(FINE_POINTS);
    expect(spread[0]).toEqual({ x: expect.closeTo(10, 6), y: -10 });
    expect(Math.max(...spread.map(({ y }) => y))).toBeLessThanOrEqual(10);
  });
});
