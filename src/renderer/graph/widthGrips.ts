/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A BAND'S WIDTH, HELD BY ITS TWO SIDES (Ivan, 2026-12-24, over Blueprint's
 * node and its two small handles: "it would be nice if those handlers tune Q
 * factor"; of the DSP's Equaliser, "same on dsp eq"). Where the two grips
 * stand and what pulling one means, for both graphs: the arithmetic alone.
 *
 * THE WIDTH IS THE BAND'S BANDWIDTH BY THE COOKBOOK'S OWN DEFINITION: from one
 * frequency where a bell has half its gain in decibels to the other, whatever
 * that gain is, which is also where a notch and a band pass are 3 dB down.
 * In the analog shape those two are the centre times and over
 * `1 / 2Q + sqrt(1 + 1 / 4Q²)`, exactly. A shelf makes its slope between the
 * same two places (about a tenth to nine tenths of it at a Q of 0.71) and a
 * pass filter turns its corner between them, so on every shape FluidEQ has,
 * grips nearer to each other are a sharper filter.
 */

/** A band as it plays: at the Q its model or Band Q makes of the one set. */
export interface IPlayedBand {
  frequency: number;
  quality: number;
  /**
   * The rate the cookbook builds it at, which squeezes a band toward half of
   * it; none for a band that plays its analog shape (`cookbookRateOf`).
   */
  sampleRate?: number;
}

export type TWidthSide = 'low' | 'high';

/** The graph's frequency axis, a logarithm, in whatever it is drawn in. */
export interface IWidthAxis {
  /** One frequency, where it stands, and how long an octave is. */
  hz: number;
  x: number;
  octave: number;
  /** The first and the last place a grip may stand at. */
  left: number;
  right: number;
  /** The nearest a grip comes to its band's node: a hand has to tell them. */
  least: number;
}

/** Where the grips are; none on a side with no room for one. */
export type TWidthGrips = Partial<Record<TWidthSide, number>>;

/** The nearest a grip comes to its node where the theme does not say. */
export const NEAREST_GRIP = 18;

/**
 * How far a hand goes for the Q to grow 2.7 times once the grips can come no
 * nearer. On the axis itself the last pixels before the node would be worth
 * whole octaves of Q each.
 */
const NARROW_FOLD = 40;

/**
 * As the biquads hold a centre, and an edge a little nearer to half the rate:
 * held at the same place, a band up there would have no width to measure.
 */
const TOP_CENTRE = 0.499;
const TOP_EDGE = 0.4999;

const OUTWARD: Record<TWidthSide, 1 | -1> = { low: -1, high: 1 };

/** Where a frequency stands before the bilinear transform bends it. */
const unbent = (hz: number, rate: number | undefined, top: number): number =>
  rate === undefined
    ? hz
    : Math.tan((Math.PI * Math.min(hz, rate * top)) / rate);

const bent = (at: number, rate: number | undefined): number =>
  rate === undefined ? at : (Math.atan(at) * rate) / Math.PI;

/** Where the band's width ends on one side, in hertz. */
export const widthEdge = (
  { frequency, quality, sampleRate }: IPlayedBand,
  side: TWidthSide,
): number => {
  const half = 1 / (2 * quality);
  const reach = half + Math.hypot(1, half);
  return bent(
    unbent(frequency, sampleRate, TOP_CENTRE) * reach ** OUTWARD[side],
    sampleRate,
  );
};

/** The Q whose width ends at `edge`, on whichever side of the band it is. */
export const qualityAtEdge = (
  { frequency, sampleRate }: Omit<IPlayedBand, 'quality'>,
  edge: number,
): number => {
  const ratio =
    unbent(edge, sampleRate, TOP_EDGE) /
    unbent(frequency, sampleRate, TOP_CENTRE);
  return 1 / Math.abs(ratio - 1 / ratio);
};

export const placeOnAxis = ({ hz, x, octave }: IWidthAxis, at: number) =>
  x + octave * Math.log2(at / hz);

export const hertzOnAxis = ({ hz, x, octave }: IWidthAxis, at: number) =>
  hz * 2 ** ((at - x) / octave);

/**
 * Where the two grips stand: at the ends of the band's width, no nearer to its
 * node than a hand can tell and never off the plot. The first band and the
 * last may have no room at all on one side, and then have the other grip only.
 * `node`: where the node is drawn, which at the plot's ends is a little
 * further in than its band.
 */
export const widthGrips = (
  band: IPlayedBand,
  axis: IWidthAxis,
  node: number = placeOnAxis(axis, band.frequency),
): TWidthGrips => {
  const grips: TWidthGrips = {};
  (['low', 'high'] as const).forEach((side) => {
    const out = OUTWARD[side];
    const room = side === 'low' ? node - axis.left : axis.right - node;
    if (room >= axis.least) {
      const wide = out * (placeOnAxis(axis, widthEdge(band, side)) - node);
      grips[side] = node + out * Math.min(room, Math.max(axis.least, wide));
    }
  });
  return grips;
};

/**
 * Takes hold of one grip. Each move, in the axis' own units and to the right,
 * answers the Q the band then has. Counted from the Q it was taken at and never
 * sent to the hand, so taking hold changes nothing; the grip stays under the
 * hand for as long as it is where the width ends.
 */
export const takeWidthGrip = (
  band: IPlayedBand,
  axis: IWidthAxis,
  side: TWidthSide,
): ((moved: number) => number) => {
  const out = OUTWARD[side];
  const own = placeOnAxis(axis, band.frequency);
  const qualityAt = (apart: number) =>
    qualityAtEdge(band, hertzOnAxis(axis, own + out * apart));
  const narrowest = qualityAt(axis.least);
  const edge = out * (placeOnAxis(axis, widthEdge(band, side)) - own);
  let apart =
    edge >= axis.least
      ? edge
      : axis.least - NARROW_FOLD * Math.log(band.quality / narrowest);
  return (moved) => {
    apart += out * moved;
    return apart >= axis.least
      ? qualityAt(apart)
      : narrowest * Math.exp((axis.least - apart) / NARROW_FOLD);
  };
};
