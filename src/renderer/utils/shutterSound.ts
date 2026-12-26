/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { reportError } from './logger';

/**
 * A camera's shutter, for the picture of the window (Ivan, 2026-12-25: "show a
 * nice flash and sound of capture"). Made here and not a recording: nobody
 * else's sound ships with the app.
 *
 * What is heard of a shutter is two blows of small metal parts, the curtain
 * opening and closing, each a tick of noise and the ring of what it hits.
 */

/** Each part's ring: how high, how long it takes to fall to a third, how loud. */
type TRing = readonly [hertz: number, fallsInS: number, level: number];

interface IBlow {
  atS: number;
  level: number;
  /** The tick itself: noise, gone in this long. */
  tickS: number;
  rings: readonly TRing[];
}

const BLOWS: readonly IBlow[] = [
  {
    atS: 0.002,
    level: 0.85,
    tickS: 0.0035,
    rings: [
      [2_350, 0.007, 0.5],
      [1_240, 0.011, 0.45],
      [310, 0.02, 0.4],
    ],
  },
  {
    atS: 0.088,
    level: 1,
    tickS: 0.005,
    rings: [
      [1_880, 0.009, 0.5],
      [960, 0.014, 0.5],
      [235, 0.026, 0.5],
    ],
  },
];
const LENGTH_S = 0.24;
const PEAK = 0.42;

/** The same noise every time: a sound that is tested is one that can be. */
const noise = () => {
  let seed = 20_261_225;
  return () => {
    seed = (seed * 48_271) % 2_147_483_647;
    return (seed / 2_147_483_647) * 2 - 1;
  };
};

/** The shutter at so many samples a second. */
export const shutterSamples = (rate: number): Float32Array<ArrayBuffer> => {
  const samples = new Float32Array(Math.ceil(LENGTH_S * rate));
  const next = noise();
  BLOWS.forEach(({ atS, level, tickS, rings }) => {
    const from = Math.round(atS * rate);
    let before = 0;
    for (let at = from; at < samples.length; at += 1) {
      const t = (at - from) / rate;
      const grain = next();
      // The difference of two neighbours: the hiss without its rumble.
      const tick = (grain - before) * 0.6 * Math.exp(-t / tickS);
      before = grain;
      const ring = rings.reduce(
        (sum, [hertz, fallsInS, loud]) =>
          sum +
          loud * Math.sin(2 * Math.PI * hertz * t) * Math.exp(-t / fallsInS),
        0,
      );
      samples[at] += level * (tick + ring);
    }
  });
  const loudest = samples.reduce(
    (most, one) => Math.max(most, Math.abs(one)),
    0,
  );
  return samples.map((one) => (one / loudest) * PEAK);
};

/** Played on whatever the window plays on, and nothing of it kept after. */
export const playShutter = () => {
  if (typeof AudioContext === 'undefined') {
    return;
  }
  const context = new AudioContext({ latencyHint: 'interactive' });
  const samples = shutterSamples(context.sampleRate);
  const buffer = context.createBuffer(1, samples.length, context.sampleRate);
  buffer.copyToChannel(samples, 0);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => {
    context.close().catch(() => undefined);
  };
  source.start();
  context
    .resume()
    .catch((error: unknown) => reportError('The shutter was not heard', error));
};
