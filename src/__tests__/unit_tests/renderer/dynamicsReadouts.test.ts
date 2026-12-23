/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the Dynamics readouts say: each band's gain as the mean of its last
 * half second, and the word that goes with that figure. Said from every
 * frame, a band working around its threshold read "Lifting", "Holding" and
 * back within a blink.
 */

import type {
  IDynamicsBandLive,
  TDynamicsState,
} from 'renderer/dsp/dynamicsLive';
import { createDynamicsReadouts } from 'renderer/dsp/useDynamicsLive';

const FRAME_MS = 16;

const band = (state: TDynamicsState, gainDb?: number): IDynamicsBandLive => ({
  state,
  now: gainDb === undefined ? undefined : { levelDb: -20, gainDb },
  trail: [],
  lowestDb: 0,
  highestDb: 0,
});

const three = (first: IDynamicsBandLive): IDynamicsBandLive[] => [
  first,
  band('untouched', 0),
  band('untouched', 0),
];

const stateOfGain = (gainDb: number): TDynamicsState => {
  if (gainDb > 0.05) {
    return 'lifting';
  }
  return gainDb < -0.05 ? 'holding' : 'untouched';
};

describe('the Dynamics readouts', () => {
  it('do not flip their word with every frame of a band around its threshold', () => {
    const readouts = createDynamicsReadouts();
    const words: TDynamicsState[] = [];
    const raw: TDynamicsState[] = [];
    for (let frame = 0; frame < 125; frame += 1) {
      const gainDb = frame % 2 === 0 ? 3 : -3;
      raw.push(stateOfGain(gainDb));
      const { said } = readouts.read(
        three(band(stateOfGain(gainDb), gainDb)),
        frame * FRAME_MS,
      );
      words.push(said[0]?.state ?? 'unknown');
    }
    const changes = (list: readonly TDynamicsState[]) =>
      list.filter((word, at) => at > 0 && word !== list[at - 1]).length;
    // Control: the frames themselves change side every time.
    expect(changes(raw)).toBe(124);
    // The first frame is said as it is; after it the mean of the swing is nothing.
    expect(changes(words)).toBeLessThanOrEqual(1);
    expect(words[words.length - 1]).toBe('untouched');
  });

  it('say a figure four times a second, and nothing new between', () => {
    const readouts = createDynamicsReadouts();
    const news: number[] = [];
    for (let frame = 0; frame < 63; frame += 1) {
      if (readouts.read(three(band('lifting', 2)), frame * FRAME_MS).isNew) {
        news.push(frame);
      }
    }
    expect(news).toHaveLength(4);
    expect(news[0]).toBe(0);
  });

  it('say the mean of the last half second, with its word', () => {
    const readouts = createDynamicsReadouts();
    let last = readouts.read(three(band('lifting', 4)), 0);
    // A quarter at +4, then a quarter at nothing: half of it is still heard.
    for (let frame = 1; frame <= 16; frame += 1) {
      last = readouts.read(three(band('lifting', 4)), frame * FRAME_MS);
    }
    expect(last.said[0]?.now?.gainDb).toBeCloseTo(4, 5);
    for (let frame = 17; frame <= 32; frame += 1) {
      last = readouts.read(three(band('untouched', 0)), frame * FRAME_MS);
    }
    expect(last.said[0]?.now?.gainDb).toBeCloseTo(2, 1);
    expect(last.said[0]?.state).toBe('lifting');
  });

  it('say that the sound stopped at once', () => {
    const readouts = createDynamicsReadouts();
    readouts.read(three(band('holding', -3)), 0);
    // Inside the first quarter: a figure would wait, silence does not.
    const { said, isNew } = readouts.read(three(band('silent')), FRAME_MS);
    expect(isNew).toBe(true);
    expect(said[0]?.state).toBe('silent');
    expect(said[0]?.now).toBeUndefined();
    // And says it once.
    expect(readouts.read(three(band('silent')), FRAME_MS * 2).isNew).toBe(
      false,
    );
  });
});
