/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import {
  exciterBandEdgesForIndex,
  organicBandEdges,
} from '../../../common/dsp/chain';
import DENOISE_LENS from './denoiseLens';
import {
  arc,
  dimPlot,
  guide,
  level,
  moment,
  reach,
  stretch,
  tag,
  type ILens,
} from './lensKit';

/**
 * What each dial does, drawn on its page's own graph while it is under the
 * pointer or in the hand (Ivan, 2026-12-23: "all options on hovering knobs,
 * like in the Exciter ... or when I turn a knob, what to display"). A dial
 * with no picture of its own still says its name and its figure there, so no
 * dial of any page is silent.
 */
type TLensPainter = (lens: ILens) => void;

const LOWEST_HZ = 20;
const HIGHEST_HZ = 20_000;

const at = (lens: ILens, hz: number) =>
  lens.plot.x?.(hz) ?? (lens.plot.left + lens.plot.right) / 2;
const up = (lens: ILens, db: number) =>
  lens.plot.y?.(db) ?? (lens.plot.top + lens.plot.floor) / 2;

/** A peak filter's edges, from its Q: where it does half of what it does. */
const edgesOf = (hz: number, q: number): [number, number] => {
  const octaves = (2 * Math.asinh(1 / (2 * Math.max(0.05, q)))) / Math.LN2;
  return [hz * 2 ** (-octaves / 2), hz * 2 ** (octaves / 2)];
};

const spoken: TLensPainter = (lens) => {
  dimPlot(lens);
  tag(lens);
};

/** On a page whose picture lights the part itself: the figure, and nothing over it. */
const named: TLensPainter = (lens) => tag(lens);

const timed =
  (times: (lens: ILens) => Parameters<typeof moment>[1]): TLensPainter =>
  (lens) => {
    dimPlot(lens);
    moment(lens, times(lens));
    tag(lens, undefined, lens.plot.top + 6);
  };

/** A stretch of the scale from one place to another, and the figure over it. */
const across =
  (
    ends: (lens: ILens) => [number, number],
    ink: 'first' | 'second' = 'first',
  ): TLensPainter =>
  (lens) => {
    const [from, to] = ends(lens).map((hz) => at(lens, hz));
    stretch(lens, from, to, lens.ink[ink]);
    tag(lens, (from + to) / 2);
  };

const atFrequency: TLensPainter = (lens) => {
  const x = at(lens, lens.dial.value);
  guide(lens, x);
  tag(lens, x);
};

/** The band a page's three dials set together: its place, its gain and its width. */
const band = (page: string): Record<string, TLensPainter> => {
  const freq = (lens: ILens) => lens.of(`${page}.band.freq`) ?? 1_000;
  const gain = (lens: ILens) => lens.of(`${page}.band.gain`) ?? 0;
  const edges = (lens: ILens) =>
    edgesOf(freq(lens), lens.of(`${page}.band.q`) ?? 1);
  return {
    [`${page}.band.freq`]: atFrequency,
    [`${page}.band.gain`]: (lens) => {
      const x = at(lens, freq(lens));
      const down = gain(lens) < 0;
      reach(
        lens,
        x,
        up(lens, 0),
        up(lens, gain(lens)),
        down ? lens.ink.second : lens.ink.first,
      );
      tag(
        lens,
        x + 74,
        down ? up(lens, gain(lens)) - 25 : up(lens, gain(lens)) - 20,
      );
    },
    [`${page}.band.q`]: across(edges),
  };
};

/** The sounds an exciter's band makes: twice, three times, four times its own. */
const harmonics =
  (
    source: (lens: ILens) => {
      hz: number;
      drive: number;
      amount: number;
      odd: number;
    },
  ): TLensPainter =>
  (lens) => {
    const { hz, drive, amount, odd } = source(lens);
    dimPlot(lens);
    const from = at(lens, hz);
    guide(lens, from);
    for (let order = 2; order <= 9 && hz * order < HIGHEST_HZ; order += 1) {
      const share = order % 2 === 0 ? 1 - odd : odd;
      const falls = order ** -(1.7 - Math.min(1, drive / 6));
      arc(
        lens,
        from,
        at(lens, hz * order),
        (0.1 + amount) * (0.25 + share) * falls * 4,
        order % 2 === 0 ? lens.ink.first : lens.ink.second,
      );
    }
    tag(lens, from);
  };

const exciterBands = ['low', 'mid', 'high'].reduce<
  Record<string, TLensPainter>
>((all, name, index) => {
  const of = (lens: ILens, dial: string, otherwise: number) =>
    lens.of(`exciter.${name}.${dial}`) ?? otherwise;
  const made = harmonics((lens) => ({
    hz: of(lens, 'freq', 1_000),
    drive: of(lens, 'drive', 2),
    amount: of(lens, 'mix', 0.3),
    odd: of(lens, 'texture', 0.5),
  }));
  return Object.assign(all, {
    [`exciter.${name}.freq`]: atFrequency,
    [`exciter.${name}.range`]: across((lens) => {
      const { lowHz, highHz } = exciterBandEdgesForIndex(
        index,
        of(lens, 'freq', 1_000),
        of(lens, 'range', 0.3),
      );
      return [lowHz, highHz];
    }),
    [`exciter.${name}.drive`]: made,
    [`exciter.${name}.mix`]: made,
    [`exciter.${name}.texture`]: made,
  });
}, {});

/** What Bass Forge makes: an octave under what came, or the harmonics over it. */
const forged =
  (side: 'below' | 'above' | 'both'): TLensPainter =>
  (lens) => {
    const split = lens.of('bassForge.forge.split') ?? 90;
    dimPlot(lens);
    if (side !== 'above') {
      const share = 0.05 + (lens.of('bassForge.forge.sub') ?? 0) * 0.7;
      [0.95, 0.75, 0.55].forEach((part) =>
        arc(lens, at(lens, split * part), at(lens, (split * part) / 2), share),
      );
    }
    if (side !== 'below') {
      const share = 0.05 + (lens.of('bassForge.forge.presence') ?? 0) * 0.7;
      [2, 3, 4, 5, 6].forEach((order) =>
        arc(
          lens,
          at(lens, split * 0.8),
          at(lens, split * 0.8 * order),
          share * order ** -0.5 * 1.3,
          lens.ink.second,
        ),
      );
    }
    guide(lens, at(lens, split), lens.ink.ink);
    tag(lens);
  };

const widthOf =
  (part: 'low' | 'mid' | 'high'): TLensPainter =>
  (lens) => {
    const low = lens.of('dimension.split.low') ?? 200;
    const high = lens.of('dimension.split.high') ?? 3_000;
    const [from, to] = {
      low: [LOWEST_HZ, low],
      mid: [low, high],
      high: [high, HIGHEST_HZ],
    }[part].map((hz) => at(lens, hz));
    stretch(lens, from, to);
    tag(lens, (from + to) / 2);
  };

/**
 * A dial that swings the sound up or down from where it was, as Bass Punch's
 * do: how far, in the graph's own decibels, from its line of nothing done.
 */
const swung =
  (spanDb: number): TLensPainter =>
  (lens) => {
    const { plot, dial } = lens;
    const from = up(lens, 0);
    const to = up(lens, dial.value * spanDb);
    dimPlot(lens);
    [0.25, 0.5, 0.75].forEach((share) =>
      reach(lens, plot.left + (plot.right - plot.left) * share, from, to),
    );
    tag(lens, undefined, Math.min(from, to) - 78);
  };

const hum: TLensPainter = (lens) => {
  const harmonicCount = Math.round(lens.of('denoise.hum.harmonics') ?? 6);
  const depth = (lens.of('denoise.hum.depth') ?? 24) / 48;
  const width = 9 - Math.min(7, (lens.of('denoise.hum.width') ?? 30) / 9);
  const { context, plot, ink } = lens;
  dimPlot(lens);
  for (let order = 1; order <= harmonicCount; order += 1) {
    const x = at(lens, 50 * order);
    context.fillStyle = `rgba(${ink.second}, 0.85)`;
    context.beginPath();
    context.roundRect(
      x - width / 2,
      plot.top,
      width,
      (plot.floor - plot.top) * Math.min(0.95, depth),
      2,
    );
    context.fill();
  }
  tag(lens);
};

const PAINTERS: Record<string, TLensPainter> = {
  ...band('eq'),
  ...band('curve'),
  'eq.dynamics.threshold': (lens) => {
    const { dial, plot } = lens;
    const [from, to] = edgesOf(
      lens.of('eq.band.freq') ?? 1_000,
      lens.of('eq.band.q') ?? 1,
    ).map((hz) => at(lens, hz));
    const y = plot.level?.(dial.value) ?? plot.top;
    level(lens, y, { from, to });
    tag(lens, (from + to) / 2, y - 60);
  },
  'eq.dynamics.saturation': across((lens) =>
    edgesOf(lens.of('eq.band.freq') ?? 1_000, lens.of('eq.band.q') ?? 1),
  ),
  'eq.whole.subsonic': across(
    ({ dial }) => [LOWEST_HZ, Math.max(LOWEST_HZ, dial.value)],
    'second',
  ),
  'eq.whole.monoBelow': across(({ dial }) => [
    LOWEST_HZ,
    Math.max(LOWEST_HZ, dial.value),
  ]),

  ...exciterBands,
  'exciter.organic.focus': atFrequency,
  'exciter.organic.range': across((lens) => {
    const { lowHz, highHz } = organicBandEdges(
      lens.of('exciter.organic.focus') ?? 700,
      lens.of('exciter.organic.range') ?? 0.3,
    );
    return [lowHz, highHz];
  }),
  'exciter.organic.amount': harmonics((lens) => ({
    hz: lens.of('exciter.organic.focus') ?? 700,
    drive: 2,
    amount: lens.of('exciter.organic.amount') ?? 0.35,
    odd: 0,
  })),

  'bassForge.forge.split': atFrequency,
  'bassForge.forge.sub': forged('below'),
  'bassForge.forge.presence': forged('above'),
  'bassForge.forge.texture': forged('above'),
  'bassForge.forge.drive': forged('above'),
  'bassForge.forge.mix': forged('both'),

  'bassPunch.punch.decay': timed(({ dial }) => ({
    releaseMs: dial.value,
    inHand: 'release',
  })),

  'dimension.width.low': widthOf('low'),
  'dimension.width.mid': widthOf('mid'),
  'dimension.width.high': widthOf('high'),
  'dimension.split.low': atFrequency,
  'dimension.split.high': atFrequency,

  'maximizer.level.ceiling': (lens) => {
    const y = up(lens, lens.dial.value);
    const middle = (lens.plot.top + lens.plot.floor) / 2;
    level(lens, y, {}, lens.ink.ink);
    level(lens, middle * 2 - y, {}, lens.ink.ink);
    tag(lens, undefined, y + 12);
  },
  'maximizer.level.drive': (lens) => {
    const { plot, dial } = lens;
    const middle = (plot.top + plot.floor) / 2;
    const from = up(lens, -12);
    const to = up(lens, -12 + dial.value);
    dimPlot(lens);
    [0.25, 0.5, 0.75].forEach((share) => {
      const x = plot.left + (plot.right - plot.left) * share;
      reach(lens, x, from, to);
      reach(lens, x, middle * 2 - from, middle * 2 - to);
    });
    tag(lens, undefined, middle - 25);
  },
  'maximizer.timing.lookAhead': timed((lens) => ({
    beforeMs: lens.dial.value,
    releaseMs: lens.of('maximizer.timing.release'),
    inHand: 'before',
  })),
  'maximizer.timing.release': timed((lens) => ({
    beforeMs: lens.of('maximizer.timing.lookAhead'),
    releaseMs: lens.dial.value,
    inHand: 'release',
  })),

  'master.level.loudness': (lens) => {
    const y = up(lens, lens.dial.value);
    level(lens, y);
    tag(lens, undefined, y + 10);
  },
  'master.level.release': timed(({ dial }) => ({
    releaseMs: dial.value,
    inHand: 'release',
  })),

  'dynamics.timing.attack': timed((lens) => ({
    attackMs: lens.dial.value,
    releaseMs: lens.of('dynamics.timing.release'),
    inHand: 'attack',
  })),
  'dynamics.timing.release': timed((lens) => ({
    attackMs: lens.of('dynamics.timing.attack'),
    releaseMs: lens.dial.value,
    inHand: 'release',
  })),

  'bassPunch.punch.attack': swung(12),
  'bassPunch.punch.sustain': swung(12),
  'bassPunch.punch.bloom': swung(12),

  ...DENOISE_LENS,
  'denoise.hum.depth': hum,
  'denoise.hum.harmonics': hum,
  'denoise.hum.width': hum,
  'denoise.voice.amount': across(() => [150, 4_500]),
};

/**
 * What to draw for a dial. Nothing where its page already explains it in its
 * own way (the De-esser, `deEsserLens.ts`; the Normalizer, whose two settings
 * are marks on its own bars).
 */
const lensPainterOf = (place: string): TLensPainter | undefined => {
  if (place.startsWith('deEsser.') || place.startsWith('normalizer.')) {
    return undefined;
  }
  return (
    PAINTERS[place] ??
    (/^(room|knobEq|dialogue|crossfade)\./.test(place) ? named : spoken)
  );
};

export default lensPainterOf;
