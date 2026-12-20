/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How the grid check reads the plot past the spectrum, and the spectrum a
 * scene hears with the analyser slope on. Every reading here stands beside
 * a control that shows the rule is what makes the difference.
 */

import type { TGridRect } from '../../../common/sceneGridCheck';
import { edgeStripsOf } from '../../../common/sceneGridEdges';
import {
  BAND_DEPTH_DB,
  LEVEL_TOLERANCE_DB,
} from '../../../common/sceneGridHeights';
import { SPECTRUM_TEXELS } from '../../../common/sceneUniformContract';
import {
  edgeCoverage,
  fillLevelSpectrum,
  fillToneSpectrum,
  levelReach,
  tiltSpectrum,
} from '../../../renderer/graph/sceneGridReading';

const WIDTH = 400;
const HEIGHT = 100;
/** The band as the graph puts it on the usual span: 20 Hz well inside. */
const RECT: TGridRect = [0.2, 0.9, 0.1, 0.9];
const GREY = 0.5;
const BODY = 0.9;

/** A picture, its first row the bottom one, as `readPixels` gives it. */
const picture = (light: (x: number, y: number) => number) => {
  const pixels = new Float32Array(WIDTH * HEIGHT);
  for (let row = 0; row < HEIGHT; row += 1) {
    for (let column = 0; column < WIDTH; column += 1) {
      pixels[row * WIDTH + column] = light(
        (column + 0.5) / WIDTH,
        (row + 0.5) / HEIGHT,
      );
    }
  }
  return pixels;
};

const WITHOUT = picture(() => GREY);
const top = 0.6;
const [LOW] = edgeStripsOf([10, 20000], RECT);

describe('how much of the strip under 20 Hz moved with the music', () => {
  const covered = (shown: Float32Array) =>
    edgeCoverage(WITHOUT, shown, WIDTH, HEIGHT, RECT, LOW);

  it("reads a body carried on to the plot's end as the whole strip", () => {
    const carried = picture((_, y) => (y >= RECT[2] && y <= top ? BODY : GREY));
    expect(covered(carried)).toBe(1);
  });

  it('reads a body that stops at 20 Hz as none of it', () => {
    const stops = picture((x, y) =>
      x >= RECT[0] && y >= RECT[2] && y <= top ? BODY : GREY,
    );
    expect(covered(stops)).toBe(0);
  });

  it('does not count the glow round a line that ends at 20 Hz', () => {
    // The light spills a few pixels past the band's end, by less and less.
    const glow = picture((x, y) => {
      if (y < RECT[2] || y > top) {
        return GREY;
      }
      const past = (RECT[0] - x) * WIDTH;
      return past <= 0 ? BODY : GREY + (BODY - GREY) * Math.exp(-past / 4);
    });
    const read = covered(glow);
    expect(read).toBeGreaterThan(0);
    expect(read).toBeLessThan(0.3);
  });

  it("counts a body that fades to nothing at the plot's end by design", () => {
    // Linear in brightness from the band's start to the strip's far end: the
    // quarter of the band's change a column must clear keeps three quarters.
    const faded = picture((x, y) => {
      if (y < RECT[2] || y > top) {
        return GREY;
      }
      const share =
        x >= RECT[0] ? 1 : Math.max(0, (x - LOW.left) / (RECT[0] - LOW.left));
      return GREY + (BODY - GREY) * share;
    });
    const read = covered(faded);
    expect(read).toBeGreaterThan(0.65);
    expect(read).toBeLessThan(0.85);
  });

  it('reads thin bars carried on as the whole strip, and stopped as none', () => {
    // Bars a third of their slot wide: two thirds of every column the band
    // has is a gap that moves nothing, past 20 Hz as before it.
    const bars = (x: number) => Math.floor(x * WIDTH) % 9 < 3;
    const carried = picture((x, y) =>
      bars(x) && y >= RECT[2] && y <= top ? BODY : GREY,
    );
    expect(covered(carried)).toBeGreaterThan(0.9);
    const stops = picture((x, y) =>
      x >= RECT[0] && bars(x) && y >= RECT[2] && y <= top ? BODY : GREY,
    );
    expect(covered(stops)).toBe(0);
  });

  it('cannot read a strip when nothing rose in the band either', () => {
    expect(covered(WITHOUT)).toBeUndefined();
  });
});

describe('the spectrum a scene hears with the analyser slope on', () => {
  const texelOf = (hz: number) =>
    Math.round((Math.log(hz / 20) / Math.log(1000)) * (SPECTRUM_TEXELS - 1));
  const db = (texel: number) => (texel / 255) * BAND_DEPTH_DB;

  it('is the spectrum untouched with the slope off', () => {
    const heard = new Uint8Array(SPECTRUM_TEXELS);
    fillToneSpectrum(heard, 200);
    const before = Uint8Array.from(heard);
    tiltSpectrum(heard, 0);
    expect(heard).toEqual(before);
  });

  it('lets a 50 Hz tone down by the slope, and leaves silence silent', () => {
    const flat = new Uint8Array(SPECTRUM_TEXELS);
    fillToneSpectrum(flat, 50);
    const heard = Uint8Array.from(flat);
    tiltSpectrum(heard, 4.5);
    const at = texelOf(50);
    // 4.5 dB an octave, 4.32 octaves under 1 kHz.
    expect(db(flat[at]) - db(heard[at])).toBeCloseTo(
      4.5 * Math.log2(1000 / 50),
      0,
    );
    expect(heard[texelOf(5000)]).toBe(0);
    const silence = new Uint8Array(SPECTRUM_TEXELS);
    tiltSpectrum(silence, 4.5);
    expect(silence.every((texel) => texel === 0)).toBe(true);
  });

  it('brings the whole spectrum down when a treble tone would pass the top', () => {
    const heard = new Uint8Array(SPECTRUM_TEXELS);
    fillToneSpectrum(heard, 10000);
    tiltSpectrum(heard, 4.5);
    expect(heard[texelOf(10000)]).toBe(255);
  });
});

/**
 * Why the place with the slope on judges tones and no heights
 * (`GRID_CHECK_SLOPE`, `studioGridCheck.ts`): a scene that stands every
 * reading exactly at its height, played a level through the slope, is read
 * off its flat line by more than the tolerance - so a height check there
 * would fail a scene drawn right.
 */
describe('heights read with the slope on', () => {
  /** A scene exactly on the scale: each column's body up to its reading. */
  const exact = (spectrum: Uint8Array) =>
    picture((x, y) => {
      const u = Math.min(1, Math.max(0, (x - RECT[0]) / (RECT[1] - RECT[0])));
      const reading = spectrum[Math.round(u * (SPECTRUM_TEXELS - 1))] / 255;
      const height = RECT[2] + (RECT[3] - RECT[2]) * reading;
      return y >= RECT[2] && y <= height ? BODY : GREY;
    });

  const readDb = (level: number, slope: number) => {
    const spectrum = new Uint8Array(SPECTRUM_TEXELS);
    fillLevelSpectrum(spectrum, level);
    tiltSpectrum(spectrum, slope);
    const reach = levelReach(WITHOUT, exact(spectrum), WIDTH, HEIGHT, RECT);
    if (reach === undefined) {
      throw new Error('the level rose');
    }
    return ((reach - RECT[2]) / (RECT[3] - RECT[2]) - 1) * BAND_DEPTH_DB;
  };

  it('reads an exact scene on its flat lines with the slope off', () => {
    [-30, -15, 0].forEach((level) =>
      expect(Math.abs(readDb(level, 0) - level)).toBeLessThanOrEqual(
        LEVEL_TOLERANCE_DB,
      ),
    );
  });

  it('reads the same scene off them with the slope on', () => {
    // 0 dB: the treble's lift lets the whole spectrum down by 19.5 dB.
    expect(readDb(0, 4.5)).toBeLessThan(-LEVEL_TOLERANCE_DB * 4);
    // -30 dB: nothing to let down, and the reader's column stands tipped up.
    expect(readDb(-30, 4.5) - -30).toBeGreaterThan(LEVEL_TOLERANCE_DB);
  });
});
