/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IEqSettings } from '../dsp/chain';
import { FilterTypeEnum } from '../constants';

/**
 * A profile's Curve played over a render, so what is measured is what is
 * heard: the rack limits through the curve and takes it off again behind the
 * Master (`chain_tone.cpp`), and the main EQ puts it on after the rack.
 *
 * Bells and shelves on the cookbook, which is all a curve from the sound
 * chat holds. The engine may build the same bands analog-matched, which
 * differs in the top octave alone and by fractions of a decibel: enough for
 * a loudness and a peak, and said where the figures are shown.
 */

interface ISection {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

const sectionOf = (
  type: FilterTypeEnum,
  frequency: number,
  gainDb: number,
  quality: number,
  rate: number,
): ISection | undefined => {
  const w0 = (2 * Math.PI * Math.min(frequency, rate * 0.49)) / rate;
  const cos = Math.cos(w0);
  const alpha = Math.sin(w0) / (2 * Math.max(quality, 0.05));
  const a = 10 ** (gainDb / 40);
  if (type === FilterTypeEnum.PK) {
    const a0 = 1 + alpha / a;
    return {
      b0: (1 + alpha * a) / a0,
      b1: (-2 * cos) / a0,
      b2: (1 - alpha * a) / a0,
      a1: (-2 * cos) / a0,
      a2: (1 - alpha / a) / a0,
    };
  }
  const root = 2 * Math.sqrt(a) * alpha;
  if (type === FilterTypeEnum.LSC) {
    const a0 = a + 1 + (a - 1) * cos + root;
    return {
      b0: (a * (a + 1 - (a - 1) * cos + root)) / a0,
      b1: (2 * a * (a - 1 - (a + 1) * cos)) / a0,
      b2: (a * (a + 1 - (a - 1) * cos - root)) / a0,
      a1: (-2 * (a - 1 + (a + 1) * cos)) / a0,
      a2: (a + 1 + (a - 1) * cos - root) / a0,
    };
  }
  if (type === FilterTypeEnum.HSC) {
    const a0 = a + 1 - (a - 1) * cos + root;
    return {
      b0: (a * (a + 1 + (a - 1) * cos + root)) / a0,
      b1: (-2 * a * (a - 1 + (a + 1) * cos)) / a0,
      b2: (a * (a + 1 + (a - 1) * cos - root)) / a0,
      a1: (2 * (a - 1 - (a + 1) * cos)) / a0,
      a2: (a + 1 - (a - 1) * cos - root) / a0,
    };
  }
  return undefined;
};

/** Plays `curve` over audio in place, piece after piece, keeping its state. */
const createCurvePlayer = (
  curve: IEqSettings | undefined,
  rate: number,
  channelCount: number,
) => {
  const sections = (curve?.enabled ? curve.bands : [])
    .filter((band) => band.enabled && !band.dynamic && band.gainDb !== 0)
    .map((band) =>
      sectionOf(
        band.type as FilterTypeEnum,
        band.frequency,
        band.gainDb,
        band.quality,
        rate,
      ),
    )
    .filter((section): section is ISection => section !== undefined);
  // Transposed direct form II: two words of state a section and channel.
  const state = Array.from(
    { length: channelCount },
    () => new Float64Array(sections.length * 2),
  );
  return (channels: readonly Float32Array[]) => {
    if (sections.length === 0) {
      return;
    }
    channels.forEach((samples, channel) => {
      const kept = state[channel];
      if (!kept) {
        return;
      }
      const out = samples;
      for (let at = 0; at < out.length; at += 1) {
        let value: number = out[at];
        for (let index = 0; index < sections.length; index += 1) {
          const section = sections[index];
          const next = section.b0 * value + kept[index * 2];
          kept[index * 2] =
            section.b1 * value - section.a1 * next + kept[index * 2 + 1];
          kept[index * 2 + 1] = section.b2 * value - section.a2 * next;
          value = next;
        }
        out[at] = value;
      }
    });
  };
};

export default createCurvePlayer;
