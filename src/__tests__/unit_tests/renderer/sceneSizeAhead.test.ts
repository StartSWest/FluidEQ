/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A scene is told the size it settles at from its first frame (Ivan,
 * 2026-12-22, Neon City: "deben mostrarse todas de una vez"): the engine starts
 * at the panel's size and climbs a second later, and scenes that count their
 * windows or columns by `uResolution` drew a few large ones first.
 */

import {
  placesByPixel,
  sceneSizeAhead,
  sizeAheadFor,
} from 'renderer/graph/sceneView';

describe('the size a scene is told of', () => {
  it('is the one the climb ends at, from the panel’s own size up', () => {
    expect(sceneSizeAhead(1, 2)).toBe(2);
    expect(sceneSizeAhead(1.5, 2)).toBeCloseTo(4 / 3);
    expect(sceneSizeAhead(2, 2)).toBe(1);
  });

  it('is its own where it does not climb', () => {
    expect(sceneSizeAhead(1, 1)).toBe(1);
    expect(sceneSizeAhead(0.7, 0.7)).toBe(1);
  });

  it('stays the same picture, sharper, past the size it was told', () => {
    expect(sceneSizeAhead(2, 1)).toBe(0.5);
  });

  it('is the buffer’s for a scene that reads the pixel it is on', () => {
    expect(sizeAheadFor(false, 2)).toBe(2);
    expect(sizeAheadFor(true, 2)).toBe(1);
    expect(sizeAheadFor(false, undefined)).toBe(1);
  });

  it('is known at once of a source with a long run of letters', () => {
    // A world's models are base64, and a megabyte of one letter is a second
    // and a half for every 32 KB to a pattern that begins with any run.
    const began = performance.now();
    expect(placesByPixel('A'.repeat(1024 * 1024))).toBe(false);
    expect(placesByPixel(`${'hash'.repeat(4096)}(gl_FragCoord.xy)`)).toBe(
      false,
    );
    expect(performance.now() - began).toBeLessThan(2000);
  });

  it.each([
    ['nothing of the pixel', 'vec4 sceneColour(vec2 uv) {}', false],
    ['its place', 'vec2 uv = gl_FragCoord.xy / uResolution;', true],
    ['its place, by another name', 'vec2 at = gl_FragCoord.xy;', true],
    ['its grain', 'col += (fxHash(gl_FragCoord.xy) - 0.5) / 255.0;', false],
    ['a grain of its own', 'float j = hash12( gl_FragCoord.xy * 0.4);', false],
    [
      'its grain and its place',
      'c += hash(gl_FragCoord.xy); vec2 p = gl_FragCoord.xy / 40.0;',
      true,
    ],
  ])('a scene that reads %s', (_what, source, byPixel) => {
    expect(placesByPixel(source)).toBe(byPixel);
  });
});
