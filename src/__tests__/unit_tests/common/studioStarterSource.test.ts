/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import fs from 'fs';
import path from 'path';
import { NIGHT_BACKGROUND_MOST } from '../../../common/sceneDaylight';
import STUDIO_STARTER_SOURCE, {
  isRingStarterSource,
  isStarterSource,
} from '../../../common/studioStarterSource';
import {
  STARTER_ANIMATION,
  STARTER_ARTWORK,
  starterManifest,
} from '../../../main/memberScenes/starterScene';

/** The starter as it was from 2026-10-24, before its picture and swallow. */
const PULSE_2026_10_24 = fs.readFileSync(
  path.join(
    __dirname,
    '../../data/read_only/studioStarter/pulse-2026-10-24.frag',
  ),
  'utf8',
);

/** The starter from 2026-11-09, before its night was made black. */
const PULSE_2026_11_09 = fs.readFileSync(
  path.join(
    __dirname,
    '../../data/read_only/studioStarter/pulse-2026-11-09.frag',
  ),
  'utf8',
);

/** The starter from 2026-11-11, its spectrum a ring round the orb. */
const PULSE_2026_11_11 = fs.readFileSync(
  path.join(
    __dirname,
    '../../data/read_only/studioStarter/pulse-2026-11-11.frag',
  ),
  'utf8',
);

/** The starter from 2026-12-06, its bars stopping at 20 Hz. */
const PULSE_2026_12_06 = fs.readFileSync(
  path.join(
    __dirname,
    '../../data/read_only/studioStarter/pulse-2026-12-06.frag',
  ),
  'utf8',
);

/** The starter from 2026-12-09, its bars past the band on the edge's reading. */
const PULSE_2026_12_09 = fs.readFileSync(
  path.join(
    __dirname,
    '../../data/read_only/studioStarter/pulse-2026-12-09.frag',
  ),
  'utf8',
);

const EARLIER = [PULSE_2026_10_24, PULSE_2026_11_09, PULSE_2026_11_11];
const BARS = [PULSE_2026_12_06, PULSE_2026_12_09];

describe('telling the starter from a scene somebody changed', () => {
  it('knows the starter New project writes now', () => {
    expect(isStarterSource(STUDIO_STARTER_SOURCE)).toBe(true);
  });

  // A project made before the starter changed still holds the old text; its
  // labels still fit it and nobody has asked an AI about it yet.
  it('knows an earlier starter, untouched, as a starter too', () => {
    expect(new Set([...EARLIER, ...BARS, STUDIO_STARTER_SOURCE]).size).toBe(6);
    [...EARLIER, ...BARS].forEach((earlier) => {
      expect(isStarterSource(earlier)).toBe(true);
    });
  });

  it('knows none once one number in it is changed', () => {
    [STUDIO_STARTER_SOURCE, ...EARLIER].forEach((source) => {
      const edited = source.replace('0.26', '0.27');
      expect(edited).not.toBe(source);
      expect(isStarterSource(edited)).toBe(false);
    });
  });

  // Their labels name a ring round the orb; the starter's now name bars on
  // the graph (`studioStarterParts.ts`).
  it('tells an earlier starter, whose spectrum is a ring, from the one now', () => {
    EARLIER.forEach((earlier) => {
      expect(isRingStarterSource(earlier)).toBe(true);
    });
    expect(isRingStarterSource(STUDIO_STARTER_SOURCE)).toBe(false);
    // The bars of 2026-12-06 and 2026-12-09 are bars, untouched or not.
    BARS.forEach((bars) => {
      expect(isRingStarterSource(bars)).toBe(false);
    });
    expect(isRingStarterSource(PULSE_2026_11_11.replace('0.26', '0.27'))).toBe(
      false,
    );
  });
});

/** A `const vec4 NAME = vec4(...)` or `vec2` from the source, as numbers. */
const vectorOf = (name: string) => {
  const found = new RegExp(
    `const vec[24] ${name} = vec[24]\\(([^)]*)\\);`,
  ).exec(STUDIO_STARTER_SOURCE);
  return found?.[1].split(',').map(Number);
};

const floatOf = (name: string) => {
  const found = new RegExp(`const float ${name} = ([0-9.]+);`).exec(
    STUDIO_STARTER_SOURCE,
  );
  return found ? Number(found[1]) : undefined;
};

describe("the starter's picture and swallow in scene.frag", () => {
  const pack = JSON.parse(starterManifest('My First Scene', 'my-first-scene'));

  // The shader samples these numbers itself; a pack that moved a place
  // without it would draw the moon's corner in the orb, or half a swallow.
  it('samples the image at the size and the places pack.json gives', () => {
    expect(vectorOf('ART_SIZE')).toEqual([
      STARTER_ARTWORK.width,
      STARTER_ARTWORK.height,
    ]);
    const [orb] = pack.pictures;
    expect(vectorOf('ORB_PICTURE')).toEqual([
      orb.x,
      orb.y,
      orb.width,
      orb.height,
    ]);
    const [swallow] = pack.artworkRegions;
    expect(vectorOf('SWALLOW_SHEET')).toEqual([
      swallow.x,
      swallow.y,
      swallow.width,
      swallow.height,
    ]);
  });

  it('cuts the swallow into the frames the Animations tab shows', () => {
    expect(floatOf('SWALLOW_FRAMES')).toBe(STARTER_ANIMATION.count);
    expect(floatOf('SWALLOW_COLUMNS')).toBe(STARTER_ANIMATION.columns);
  });
});

// Ivan, 2026-11-11: "all scenes I build always make night at 0 too light".
// Every new project begins as this scene, and the member's AI builds on what
// it finds: a starter with a purple wash for a night teaches one. Drawn on
// the GPU at Daylight 0 in silence the starter's background measured 6.8%
// of full brightness before, over the line a night is held to, and 2.3%
// after. A test cannot draw it; it can hold the colours the measurement was
// of. The starter writes them straight to the screen, with no tone curve.
describe("the starter's night", () => {
  const colourOf = (name: string) => {
    const found = new RegExp(`const vec3 ${name} = vec3\\(([^)]*)\\);`).exec(
      STUDIO_STARTER_SOURCE,
    );
    return found?.[1].split(',').map(Number) ?? [];
  };

  it.each(['NIGHT_HIGH', 'NIGHT_LOW'])(
    'keeps %s of its sky under the line a night is held to',
    (name) => {
      const colour = colourOf(name);
      expect(colour).toHaveLength(3);
      expect(Math.max(...colour)).toBeLessThanOrEqual(
        NIGHT_BACKGROUND_MOST / 100,
      );
    },
  );

  it('lights the sky from the music, and next to nothing of it in silence', () => {
    // What the mids add over the horizon: its share with no music playing.
    const found = /c \+= DUSK \* \(([0-9.]+) \+ ([0-9.]+) \* gMids\)/.exec(
      STUDIO_STARTER_SOURCE,
    );
    expect(Number(found?.[1])).toBeLessThanOrEqual(0.03);
    expect(Number(found?.[2])).toBeGreaterThanOrEqual(0.5);
  });
});

// Every new project begins as this scene, and the member's AI builds on what
// it finds: the starter is a graph scene, and its bars stand on the grid.
describe("the starter's spectrum on the graph", () => {
  it('is marked a graph scene, so the grid check and Publish hold it to it', () => {
    const pack = JSON.parse(starterManifest('My First Scene', 'my-first'));
    expect(pack.graph).toBe(true);
  });

  it('measures the axis in the graph’s own octaves, and centres a bar on 1 kHz', () => {
    expect(floatOf('OCTAVES')).toBeCloseTo(Math.log2(1000), 5);
    // fract(perOctave * log2(50)) moves the bars so one is centred on 1 kHz,
    // 50 times 20 Hz: then 100 Hz, 10 kHz and every third-octave line the
    // grid check plays fall on a bar's middle.
    expect(STUDIO_STARTER_SOURCE).toContain(
      `fract(perOctave * ${Math.log2(50).toFixed(6)})`,
    );
  });

  it('reads the spectrum through the band, never across the panel', () => {
    expect(STUDIO_STARTER_SOURCE).toMatch(
      /uSpectrumRect\.y - uSpectrumRect\.x/,
    );
  });
});
