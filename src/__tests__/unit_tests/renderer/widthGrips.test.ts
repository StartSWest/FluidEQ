/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { FilterTypeEnum } from 'common/constants';
import { biquadCoefficients, biquadMagnitudeDb } from 'renderer/dsp/biquad';
import {
  hertzOnAxis,
  placeOnAxis,
  qualityAtEdge,
  takeWidthGrip,
  widthEdge,
  widthGrips,
  type IPlayedBand,
  type IWidthAxis,
  type TWidthSide,
} from 'renderer/graph/widthGrips';

const SIDES: readonly TWidthSide[] = ['low', 'high'];

/** The main graph's plot: 10 Hz to 20 kHz over 1100 pixels, 100 an octave. */
const AXIS: IWidthAxis = {
  hz: 10,
  x: 0,
  octave: 1100 / Math.log2(2000),
  left: 5,
  right: 1095,
  least: 20,
};

/** What the cookbook's own filter does at a frequency, in dB. */
const playedAt = (
  type: FilterTypeEnum,
  { frequency, quality, sampleRate = 48_000 }: IPlayedBand,
  gainDb: number,
  hz: number,
) =>
  biquadMagnitudeDb(
    biquadCoefficients({ type, frequency, gainDb, quality }, sampleRate),
    hz,
    sampleRate,
  );

describe('where a band’s width ends', () => {
  it('is where the bell that plays has half its gain, at any gain, Q and rate', () => {
    [44_100, 48_000, 96_000].forEach((sampleRate) =>
      [40, 1000, 9000, 16_000].forEach((frequency) =>
        [0.4, 1.41, 6].forEach((quality) =>
          [12, 3, -7.5].forEach((gainDb) => {
            const band = { frequency, quality, sampleRate };
            SIDES.forEach((side) =>
              expect(
                playedAt(
                  FilterTypeEnum.PK,
                  band,
                  gainDb,
                  widthEdge(band, side),
                ),
              ).toBeCloseTo(gainDb / 2, 6),
            );
          }),
        ),
      ),
    );
  });

  it('is where a notch and a band pass are 3 dB down', () => {
    const band = { frequency: 9000, quality: 2.2, sampleRate: 48_000 };
    SIDES.forEach((side) =>
      [FilterTypeEnum.NO, FilterTypeEnum.BP].forEach((type) =>
        expect(playedAt(type, band, 0, widthEdge(band, side))).toBeCloseTo(
          -3.0103,
          3,
        ),
      ),
    );
  });

  // The control: near half the rate the squeezed band and its analog shape are
  // far apart, so the two cases above could not pass with either one for both.
  it('tells a band the cookbook squeezes from one that plays its analog shape', () => {
    const band = { frequency: 16_000, quality: 1.41 };
    const squeezed = widthEdge({ ...band, sampleRate: 48_000 }, 'high');
    const analog = widthEdge(band, 'high');
    expect(squeezed).toBeLessThan(19_000);
    expect(analog).toBeGreaterThan(22_000);
    expect(
      playedAt(FilterTypeEnum.PK, { ...band, sampleRate: 48_000 }, 12, 22_000),
    ).toBeLessThan(3);
  });

  it('gives back the Q from either end', () => {
    [undefined, 48_000].forEach((sampleRate) =>
      [0.1, 0.71, 4.32, 18].forEach((quality) => {
        const band = { frequency: 3000, quality, sampleRate };
        SIDES.forEach((side) =>
          expect(qualityAtEdge(band, widthEdge(band, side))).toBeCloseTo(
            quality,
            6,
          ),
        );
      }),
    );
  });
});

describe('where the two grips stand', () => {
  const nodeOf = (frequency: number) => placeOnAxis(AXIS, frequency);

  it('stand at the ends of the width, as far on one side as on the other', () => {
    const band = { frequency: 1000, quality: 1.41 };
    const { low = NaN, high = NaN } = widthGrips(band, AXIS);
    expect(hertzOnAxis(AXIS, low)).toBeCloseTo(widthEdge(band, 'low'), 6);
    expect(hertzOnAxis(AXIS, high)).toBeCloseTo(widthEdge(band, 'high'), 6);
    expect(nodeOf(1000) - low).toBeCloseTo(high - nodeOf(1000), 6);
    // Half an octave each side of a Q of 1.41.
    expect(high - nodeOf(1000)).toBeCloseTo(AXIS.octave / 2, 0);
  });

  it('come no nearer to the node than a hand can tell, and never off the plot', () => {
    const narrow = widthGrips({ frequency: 1000, quality: 30 }, AXIS);
    expect(nodeOf(1000) - (narrow.low ?? NaN)).toBeCloseTo(20, 6);
    expect((narrow.high ?? NaN) - nodeOf(1000)).toBeCloseTo(20, 6);
    expect(widthGrips({ frequency: 1000, quality: 0.01 }, AXIS)).toEqual({
      low: 5,
      high: 1095,
    });
  });

  it('leave the first and the last band the one grip there is room for', () => {
    const wide = 1.41;
    expect(
      Object.keys(widthGrips({ frequency: 10, quality: wide }, AXIS, 12)),
    ).toEqual(['high']);
    expect(
      Object.keys(widthGrips({ frequency: 20_000, quality: wide }, AXIS, 1088)),
    ).toEqual(['low']);
    // The control: a little further in, both fit.
    expect(
      Object.keys(widthGrips({ frequency: 14, quality: wide }, AXIS)),
    ).toEqual(['low', 'high']);
  });
});

describe('pulling one', () => {
  const band = { frequency: 1000, quality: 1.41 };

  it.each(SIDES)(
    'keeps the %s grip under the hand, and takes the other with it',
    (side) => {
      const before = widthGrips(band, AXIS);
      const pull = takeWidthGrip(band, AXIS, side);
      const out = side === 'low' ? -1 : 1;
      let moved = 0;
      [30, 25, -40].forEach((step) => {
        moved += out * step;
        const after = widthGrips({ ...band, quality: pull(out * step) }, AXIS);
        const grew = out * moved;
        expect(after[side]).toBeCloseTo((before[side] ?? NaN) + moved, 6);
        expect((after.high ?? NaN) - (after.low ?? NaN)).toBeCloseTo(
          (before.high ?? NaN) - (before.low ?? NaN) + 2 * grew,
          6,
        );
      });
    },
  );

  it('is a wider band outward and a narrower one inward', () => {
    expect(takeWidthGrip(band, AXIS, 'high')(20)).toBeLessThan(1.41);
    expect(takeWidthGrip(band, AXIS, 'low')(20)).toBeGreaterThan(1.41);
  });

  it('changes nothing by being taken, however narrow the band', () => {
    [0.05, 1.41, 9, 33.33].forEach((quality) =>
      SIDES.forEach((side) =>
        expect(takeWidthGrip({ ...band, quality }, AXIS, side)(0)).toBeCloseTo(
          quality,
          6,
        ),
      ),
    );
  });

  it('goes on narrowing, never by a leap, once the grip can come no nearer', () => {
    const pull = takeWidthGrip(band, AXIS, 'high');
    const seen = Array.from({ length: 150 }, () => pull(-1));
    seen.slice(1).forEach((quality, index) => {
      expect(quality).toBeGreaterThan(seen[index]);
      expect(quality / seen[index]).toBeLessThan(1.06);
    });
    expect(seen[149]).toBeGreaterThan(33);
    // And back by the same way.
    expect(pull(150)).toBeCloseTo(1.41, 6);
  });

  it('answers a Q at the very top of the range too', () => {
    [31_000, 40_100, 44_100].forEach((sampleRate) =>
      SIDES.forEach((side) => {
        const pull = takeWidthGrip(
          { frequency: 20_000, quality: 2, sampleRate },
          AXIS,
          side,
        );
        [0, 40, -90, 300].forEach((moved) =>
          expect(Number.isFinite(pull(moved))).toBe(true),
        );
      }),
    );
  });
});
